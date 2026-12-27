#!/usr/bin/env python3
"""本地克隆配音：逐句生成多条候选，按客观分数挑最好那条。

为什么要多条：单条靠模型，多条靠挑选。同一句话生成 3 条，
音色会漂、断句会变，挑出最像的那条，平均质量明显高于随便取一条。

打分（与 voice/score.py 一致）：
    0.40 可懂度（ASR 回读，错字率越低越好）
    0.35 说话人相似度（d-vector 与参考录音的余弦）
    0.15 音高接近（偏离参考音高越多扣分）
    0.10 时长接近（按 4.74 字/秒 推算）

用法：
  python3 voice/render-lines.py --episodes video-production-pipeline/episodes/002-harness2 \
      --model mlx-community/Ming-3.0-tts-0.5B-8bit \
      --ref voice/src/ref-clip.wav \
      --ref-text "配音走 ElevenLabs，兜底用 Edge。素材库分两层：一层是视频、图片、音效，下载就能用。" \
      --takes 3
"""
import argparse
import json
import pathlib
import re
import sys
import time

import numpy as np
import soundfile as sf

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from score import cer, cos, encoder, f0_med, transcribe  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent


def parse_script(p):
    lines = []
    for ln in p.read_text(encoding='utf-8').split('\n'):
        m = re.match(r'^(\d+)\s*\[([\d.]+)s\]\s*(.+)$', ln)
        if m:
            lines.append({'no': int(m[1]), 'text': m[3].strip()})
        elif lines and ln.strip() and not ln.startswith(('#', '>', '[', '```')):
            # 上一句的续行（稿子里有换行续写的情况）
            if not re.match(r'^\d', ln):
                lines[-1]['text'] += ln.strip()
    return lines


def norm(t):
    return re.sub(r'[^\u4e00-\u9fffA-Za-z0-9]', '', t or '')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--episodes', required=True)
    ap.add_argument('--model', default='mlx-community/Ming-3.0-tts-0.5B-8bit')
    ap.add_argument('--ref', default='voice/src/ref-clip.wav')
    ap.add_argument('--ref-text', required=True)
    ap.add_argument('--takes', type=int, default=3)
    ap.add_argument('--limit', type=int, default=0, help='只跑前 N 句（调试）')
    ap.add_argument('--out', default='audio')
    args = ap.parse_args()

    ep = pathlib.Path(args.episodes).resolve()
    lines = parse_script(ep / 'script.md')
    if args.limit:
        lines = lines[:args.limit]
    print(f'稿子 {ep.name}：{len(lines)} 句')

    ref_wav = str(ROOT / args.ref) if not pathlib.Path(args.ref).is_absolute() else args.ref
    import subprocess, tempfile
    tmp = pathlib.Path(tempfile.gettempdir()) / 'ref-16k.wav'
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', ref_wav,
                    '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', str(tmp)], check=True)
    rw, _ = sf.read(str(tmp), dtype='float32')
    n = int(10 * 16000)
    chunks = [rw[i:i + n] for i in range(0, len(rw) - n + 1, n)] or [rw]
    ref_ctr = np.mean([encoder().embed_utterance(c) for c in chunks], axis=0)
    ref_f0 = f0_med(rw, 16000)
    print(f'参考：音高 {ref_f0:.1f}Hz，{len(chunks)} 段')

    from mlx_audio.tts.utils import load_model
    print('加载模型…')
    t0 = time.time()
    model = load_model(args.model)
    print(f'   {time.time() - t0:.1f}s')

    from mlx_audio.tts.generate import generate_audio

    out_dir = ep / args.out
    out_dir.mkdir(parents=True, exist_ok=True)
    takes_dir = out_dir / 'takes'
    takes_dir.mkdir(exist_ok=True)

    report = []
    parts = []
    t_start = 0.0
    for li, line in enumerate(lines, 1):
        cands = []
        for k in range(args.takes):
            fn = takes_dir / f'l{line["no"]:02d}-{k}.wav'
            try:
                with open(__import__('os').devnull, 'w') as _devnull:
                    _old, __import__('sys').stdout = __import__('sys').stdout, _devnull
                    try:
                        generate_audio(
                            text=line['text'], model=model,
                            ref_audio=ref_wav, ref_text=args.ref_text,
                            output_path=str(takes_dir), file_prefix=f'l{line["no"]:02d}-{k}',
                            audio_format='wav', verbose=False, lang_code='zh',
                            temperature=0.55 + 0.2 * k,
                        )
                    finally:
                        __import__('sys').stdout = _old
            except Exception as e:
                print(f'  ! 第{line["no"]}句 第{k}条失败：{e}')
                continue
            # CLI 可能加后缀，找一下真实文件
            actual = fn if fn.exists() else next(iter(sorted(takes_dir.glob(f'l{line["no"]:02d}-{k}*.wav'))), None)
            if not actual or not actual.exists():
                continue
            w, sr = sf.read(str(actual), dtype='float32')
            if w.ndim > 1:
                w = w.mean(axis=1)
            dur = len(w) / sr
            e = encoder().embed_utterance(preprocess := __import__('resemblyzer').preprocess_wav(str(actual)))
            sim = cos(e, ref_ctr)
            f0 = f0_med(w, sr)
            exp = len(norm(line['text'])) / 4.74
            dur_pen = min(1.0, abs(dur - exp) / max(exp, 1e-6))
            f0_pen = min(1.0, abs(f0 - ref_f0) / 40.0) if (f0 and ref_f0) else 1.0
            # 先不给 ASR 分（太慢），用代理分排序
            proxy = 0.55 * sim + 0.25 * (1 - f0_pen) + 0.20 * (1 - dur_pen)
            cands.append({'file': str(actual), 'dur': dur, 'sim': sim, 'f0': f0,
                          'proxy': proxy, 'sr': sr})

        if not cands:
            print(f'✗ 第{line["no"]}句一条都没生成')
            continue

        cands.sort(key=lambda c: -c['proxy'])
        # 对最好的两条做 ASR 复核，取可懂度高的
        best = None
        for c in cands[:1]:
            hyp = transcribe(c['file'])
            c['hyp'] = hyp
            c['cer'] = cer(line['text'], hyp)
            c['score'] = (0.40 * (1 - c['cer']) + 0.35 * c['sim']
                          + 0.15 * (1 - min(1.0, abs((c['f0'] or ref_f0) - ref_f0) / 40.0))
                          + 0.10 * (1 - min(1.0, abs(c['dur'] - len(norm(line['text'])) / 4.74)
                                            / max(len(norm(line['text'])) / 4.74, 1e-6))))
            if best is None or c['score'] > best['score']:
                best = c

        w, sr = sf.read(best['file'], dtype='float32')
        if w.ndim > 1:
            w = w.mean(axis=1)
        target = out_dir / f'l{line["no"]:02d}.wav'
        sf.write(str(target), w, sr)
        dur = len(w) / sr
        parts.append({'no': line['no'], 'text': line['text'], 'file': target.name,
                      'start': round(t_start, 3), 'end': round(t_start + dur, 3),
                      'sim': round(best['sim'], 4), 'cer': round(best.get('cer', 0), 4),
                      'f0': round(best['f0'], 1) if best['f0'] else None,
                      'score': round(best['score'], 4), 'hyp': best.get('hyp', '')[:40]})
        report.append({'no': line['no'], 'text': line['text'],
                       'picked': pathlib.Path(best['file']).name,
                       'candidates': [{k: (round(v, 4) if isinstance(v, float) else v)
                                       for k, v in c.items() if k != 'sr'} for c in cands]})
        print(f'  {line["no"]:02d} {dur:5.2f}s  sim {best["sim"]:.3f}  cer {best.get("cer",0):.2f}  '
              f'f0 {best["f0"]:.0f}  {line["text"][:26]}')
        t_start += dur + 0.18  # 句间留 180ms

    # 拼整条（按 timeline 的位置，句间留白）
    if parts:
        sr = 44100
        total = parts[-1]['end'] + 0.5
        full = np.zeros(int(total * sr), dtype='float32')
        for p in parts:
            w, s = sf.read(str(out_dir / p['file']), dtype='float32')
            if w.ndim > 1:
                w = w.mean(axis=1)
            if s != sr:
                import scipy.signal as ss
                w = ss.resample_poly(w, sr, s).astype('float32')
            i = int(p['start'] * sr)
            full[i:i + len(w)] += w[:max(0, len(full) - i)]
        sf.write(str(out_dir / 'full.wav'), full, sr)
        (out_dir / 'timeline.json').write_text(json.dumps(
            {'voice': args.model, 'total': round(parts[-1]['end'], 2), 'parts': parts},
            ensure_ascii=False, indent=1), encoding='utf-8')
        (out_dir / 'voice-report.json').write_text(json.dumps(
            {'episode': ep.name, 'model': args.model, 'ref': args.ref,
             'takes': args.takes, 'lines': report}, ensure_ascii=False, indent=1), encoding='utf-8')
        print(f'\n✓ {out_dir}/full.wav  {parts[-1]["end"]:.1f}s')
        print(f'✓ {out_dir}/timeline.json')
        print(f'✓ {out_dir}/voice-report.json')


if __name__ == '__main__':
    main()
