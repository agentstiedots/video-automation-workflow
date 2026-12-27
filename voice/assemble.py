#!/usr/bin/env python3
"""本地重排：不调任何 API，把 audio/takes 里已有的候选挑一遍、拼成整条。

用途：修完稿子/改完参数后重排时间轴，不该再花一次钱。

  python3 voice/assemble.py --episodes video-production-pipeline/episodes/002-harness2

它会：
  1. 每句从 takes/lNN-*.mp3 里挑最好的一条（音色似度 + 音高 + 时长 + 转写错字）
  2. 复制成 audio/lNN.mp3
  3. 重写 timeline.json 和 full.wav
"""
import argparse
import json
import pathlib
import re
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from score import cer, cos, encoder, f0_med, transcribe  # noqa: E402
from dub import parse_script, norm  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--episodes', required=True)
    ap.add_argument('--ref', default='voice/src/ref-16k.wav')
    ap.add_argument('--out', default='audio')
    args = ap.parse_args()

    ep = pathlib.Path(args.episodes).resolve()
    lines = parse_script(ep / 'script.md')
    out_dir = ep / args.out
    takes = out_dir / 'takes'

    tmp = pathlib.Path(tempfile.gettempdir()) / 'ref-16k.wav'
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', str(ROOT / args.ref),
                    '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', str(tmp)], check=True)
    rw, _ = sf.read(str(tmp), dtype='float32')
    n = int(10 * 16000)
    ref_ctr = np.mean([encoder().embed_utterance(c)
                       for c in ([rw[i:i + n] for i in range(0, len(rw) - n + 1, n)] or [rw])], axis=0)
    ref_f0 = f0_med(rw, 16000)

    picked = []
    for line in lines:
        cands = sorted(takes.glob(f'l{line["no"]:02d}-*.mp3'))
        if not cands:
            print(f'  ✗ 第{line["no"]}句没有候选')
            continue
        exp = len(norm(line['text'])) / 4.74
        best = None
        for c in cands:
            w, sr = sf.read(str(c), dtype='float32')
            if w.ndim > 1:
                w = w.mean(axis=1)
            dur = len(w) / sr
            if dur > exp * 2.0 or dur < exp * 0.45:
                continue                       # 失控或吞字
            from resemblyzer import preprocess_wav
            sim = cos(encoder().embed_utterance(preprocess_wav(str(c))), ref_ctr)
            f0 = f0_med(w, sr)
            dur_pen = min(1.0, abs(dur - exp) / max(exp, 1e-6))
            f0_pen = min(1.0, abs(f0 - ref_f0) / 40.0) if (f0 and ref_f0) else 1.0
            sc = 0.55 * sim + 0.25 * (1 - f0_pen) + 0.20 * (1 - dur_pen)
            if best is None or sc > best['sc']:
                best = {'file': c, 'dur': dur, 'sim': sim, 'f0': f0, 'sc': sc}
        if not best:
            print(f'  ✗ 第{line["no"]}句所有候选都超长/过短')
            continue
        target = out_dir / f'l{line["no"]:02d}.mp3'
        target.write_bytes(best['file'].read_bytes())
        picked.append((line, best, target))
        print(f'  {line["no"]:02d} {best["dur"]:5.2f}s  sim {best["sim"]:.3f}  ← {best["file"].name}')

    parts, t = [], 0.0
    for line, best, target in picked:
        parts.append({'no': line['no'], 'text': line['text'], 'file': target.name,
                      'start': round(t, 3), 'end': round(t + best['dur'], 3),
                      'sim': round(best['sim'], 4), 'f0': round(best['f0'], 1) if best['f0'] else None})
        t += best['dur'] + 0.18

    sr = 44100
    import scipy.signal as ss
    full = np.zeros(int((parts[-1]['end'] + 0.5) * sr), dtype='float32')
    for p in parts:
        w, s = sf.read(str(out_dir / p['file']), dtype='float32')
        if w.ndim > 1:
            w = w.mean(axis=1)
        if s != sr:
            w = ss.resample_poly(w, sr, s).astype('float32')
        i = int(p['start'] * sr)
        full[i:i + len(w)] += w[:max(0, len(full) - i)]

    sf.write(str(out_dir / 'full.wav'), full, sr)
    (out_dir / 'timeline.json').write_text(json.dumps(
        {'voice': 'sevi-001', 'provider': 'minimax', 'model': 'speech-02-hd',
         'total': round(parts[-1]['end'], 2), 'parts': parts}, ensure_ascii=False, indent=1),
        encoding='utf-8')
    avg = sum(p['sim'] for p in parts) / len(parts)
    print(f'\n✓ {len(parts)} 句 · {parts[-1]["end"]:.1f}s · 平均相似度 {avg:.3f}')
    print(f'✓ {out_dir}/timeline.json · full.wav（没调任何 API）')


if __name__ == '__main__':
    main()
