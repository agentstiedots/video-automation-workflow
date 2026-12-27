#!/usr/bin/env python3
"""给一条配音打分，用来在多个候选里挑最好的那条。

四个指标，缺一个都会翻车：

  cer     字符错误率。模型可能吞字、念错，听感再好也废
  sim     说话人相似度。这是「像不像我」的主指标
  f0      音高偏差。样本 119Hz，出来 90Hz 就是换了个人
  dur     时长偏差。太短 = 漏字，太长 = 拖沓

综合分 = 0.40*(1-cer) + 0.35*sim + 0.15*音高接近 + 0.10*时长接近

用法：
  python3 voice/score.py --ref voice/src/ref-16k.wav --text "原句" a.wav b.wav
  python3 voice/score.py --ref ... --text ... --json a.wav b.wav
"""
import sys
import json
import re
import difflib
import pathlib

import numpy as np
import soundfile as sf
from resemblyzer import VoiceEncoder, preprocess_wav
import subprocess
import tempfile


def to16k(path):
    tmp = pathlib.Path(tempfile.gettempdir()) / f'score-{pathlib.Path(path).stem}.wav'
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', str(path),
                    '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', str(tmp)], check=True)
    return str(tmp)


def norm(t):
    return re.sub(r'[^\u4e00-\u9fffA-Za-z0-9]', '', t or '')


def cer(ref, hyp):
    r, h = norm(ref), norm(hyp)
    if not r:
        return 0.0
    sm = difflib.SequenceMatcher(None, r, h)
    same = sum(b.size for b in sm.get_matching_blocks())
    return round(1 - same / len(r), 4)


def f0_med(w, sr, fmin=60, fmax=400):
    frame, hop = 1024, 256
    win = np.hanning(frame).astype('float32')
    lo, hi = int(sr / fmax), int(sr / fmin)
    vals = []
    for i in range(0, len(w) - frame, hop):
        x = w[i:i + frame] * win
        if np.sqrt((x ** 2).mean()) < 1e-3:
            continue
        x = x - x.mean()
        ac = np.correlate(x, x, mode='full')[frame - 1:]
        seg = ac[lo:min(hi, len(ac))]
        if ac[0] <= 0 or len(seg) == 0:
            continue
        p = int(np.argmax(seg)) + lo
        if ac[p] / ac[0] < 0.3:
            continue
        vals.append(sr / p)
    return float(np.median(vals)) if vals else None


def cos(a, b):
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))


_enc = None
_asr = None


def encoder():
    global _enc
    if _enc is None:
        _enc = VoiceEncoder('cpu')
    return _enc


def asr_model():
    global _asr
    if _asr is None:
        from faster_whisper import WhisperModel
        _asr = WhisperModel('small', device='cpu', compute_type='int8')
    return _asr


def transcribe(path):
    segs, _ = asr_model().transcribe(path, language='zh', vad_filter=True, beam_size=5)
    return ''.join(s.text for s in segs)


def main(argv):
    as_json = '--json' in argv
    argv = [a for a in argv if a != '--json']
    ref = argv[argv.index('--ref') + 1]
    text = argv[argv.index('--text') + 1]
    files = [a for a in argv if not a.startswith('--') and a not in (ref, text)]
    if not files:
        print(__doc__)
        return 2

    ref_wav = preprocess_wav(to16k(ref))
    n = int(10 * 16000)
    ref_chunks = [ref_wav[i:i + n] for i in range(0, len(ref_wav) - n + 1, n)] or [ref_wav]
    ref_ctr = np.mean([encoder().embed_utterance(c) for c in ref_chunks], axis=0)
    ref_f0 = f0_med(*sf.read(to16k(ref), dtype='float32'))

    rows = []
    for f in files:
        p16 = to16k(f)
        w, sr = sf.read(p16, dtype='float32')
        dur = len(w) / sr
        hyp = transcribe(p16)
        sim = cos(encoder().embed_utterance(preprocess_wav(p16)), ref_ctr)
        f0 = f0_med(w, sr)

        # 参考时长：样本语速 4.74 字/秒
        exp = len(norm(text)) / 4.74
        dur_pen = min(1.0, abs(dur - exp) / max(exp, 1e-6))
        f0_pen = min(1.0, abs(f0 - ref_f0) / 40.0) if (f0 and ref_f0) else 1.0

        score = 0.40 * (1 - cer(text, hyp)) + 0.35 * sim + 0.15 * (1 - f0_pen) + 0.10 * (1 - dur_pen)
        rows.append({
            'file': f, 'dur': round(dur, 2), 'f0': round(f0, 1) if f0 else None,
            'sim': round(sim, 4), 'cer': cer(text, hyp),
            'hyp': hyp[:60], 'score': round(float(score), 4),
        })

    rows.sort(key=lambda r: -r['score'])
    out = {'text': text, 'ref_f0': round(ref_f0, 1) if ref_f0 else None,
           'exp_dur': round(len(norm(text)) / 4.74, 2), 'candidates': rows}

    if as_json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
        return 0

    print(f"\n原句：{text}")
    print(f"参考音高 {out['ref_f0']}Hz，期望时长 {out['exp_dur']}s\n")
    print(f"{'文件':<28}{'综合':>7}{'相似':>7}{'错字':>7}{'音高':>7}{'时长':>7}  转写")
    print('-' * 92)
    for r in rows:
        print(f"{pathlib.Path(r['file']).name[:28]:<28}{r['score']:>7.3f}{r['sim']:>7.3f}"
              f"{r['cer']:>7.2f}{(r['f0'] or 0):>7.1f}{r['dur']:>7.2f}  {r['hyp'][:22]}")
    print()
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
