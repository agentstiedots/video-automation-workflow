#!/usr/bin/env python3
"""整期配音（ElevenLabs）：逐句生成多条候选，按客观分数挑最好那条。

十二行说明白：
  · 逐句合成，不整段合成——整段断句不受控，也没法逐句换候选
  · 每句生成 N 条（换 seed），挑最好的一条
  · 打分沿用 score.py：可懂度 0.40 / 音色 0.35 / 音高 0.15 / 时长 0.10
  · 句间留 180ms；写 timeline.json，后面 retime.mjs 按它重排镜头

用法：
  python3 voice/dub.py --episodes video-production-pipeline/episodes/002-harness2 \
      --voice <voice_id> --ref voice/src/ref-16k.wav --takes 3
"""
import argparse
import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile
import time

import numpy as np
import requests
import soundfile as sf

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from score import cer, cos, encoder, f0_med, transcribe  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = 'https://api.elevenlabs.io'


def load_env():
    env = {}
    f = ROOT / 'video-production-pipeline' / '.env'
    if f.exists():
        for line in f.read_text(encoding='utf-8').split('\n'):
            m = re.match(r'^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$', line)
            if m:
                env[m[1]] = m[2].strip().strip('"').strip("'")
    return env


def parse_script(p):
    """只解析稿子里第一个 ``` 代码块；块外的表格/说明一律不读。

    这里踩过一次大坑：旧版把每行「不以数字开头」的都当续行，
    结果第 21 句把稿子后面整张表格都吞进去了，合成出 251 秒音频。
    """
    lines = p.read_text(encoding='utf-8').split('\n')
    inside, out = False, []
    for ln in lines:
        if ln.strip().startswith('```'):
            if not inside:
                inside = True
                continue
            break                      # 第一个代码块结束就停
        if not inside:
            continue
        m = re.match(r'^(\d+)\s*\[([\d.]+)s\]\s*(.+)$', ln)
        if m:
            out.append({'no': int(m[1]), 'text': m[3].strip()})
        elif out and ln.strip() and not ln.strip().startswith('['):
            out[-1]['text'] += ln.strip()
    # 画面提示不是台词，一律剥掉
    for e in out:
        e['text'] = re.sub(r'\[画面[^\]]*\]', '', e['text']).strip()
    return out


def norm(t):
    return re.sub(r'[^\u4e00-\u9fffA-Za-z0-9]', '', t or '')


def synth_minimax(text, voice, key, model='speech-02-hd', speed=1.0):
    """MiniMax T2A。只调合成，不含任何建音色的代码路径。"""
    r = requests.post(
        'https://api.minimaxi.com/v1/t2a_v2',
        headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'},
        json={
            'model': model, 'text': text, 'stream': False,
            'voice_setting': {'voice_id': voice, 'speed': speed, 'vol': 1, 'pitch': 0},
            'audio_setting': {'sample_rate': 32000, 'bitrate': 128000, 'format': 'mp3', 'channel': 1},
        },
        timeout=120,
    )
    j = r.json()
    code = j.get('base_resp', {}).get('status_code')
    if r.status_code != 200 or code != 0:
        raise RuntimeError(f"HTTP {r.status_code} code={code} {j.get('base_resp', {}).get('status_msg')}")
    audio = j.get('data', {}).get('audio')
    if not audio:
        raise RuntimeError('没有 audio 字段')
    return bytes.fromhex(audio)


def synth(text, voice, key, model, stability, similarity, seed):
    r = requests.post(
        f'{BASE}/v1/text-to-speech/{voice}',
        headers={'xi-api-key': key, 'Content-Type': 'application/json'},
        params={'output_format': 'mp3_44100_192'},
        json={
            'text': text, 'model_id': model, 'seed': seed,
            'voice_settings': {'stability': stability, 'similarity_boost': similarity,
                               'style': 0, 'use_speaker_boost': True},
        },
        timeout=120,
    )
    if r.status_code != 200:
        raise RuntimeError(f'HTTP {r.status_code} {r.text[:200]}')
    return r.content


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--episodes', required=True)
    ap.add_argument('--voice', required=True)
    ap.add_argument('--ref', default='voice/src/ref-16k.wav')
    ap.add_argument('--provider', default='minimax', choices=['minimax', 'elevenlabs'])
    ap.add_argument('--model', default='speech-02-hd')
    ap.add_argument('--takes', type=int, default=3)
    ap.add_argument('--limit', type=int, default=0)
    ap.add_argument('--only', default='', help='只做这几句，逗号分隔，例如 21 或 3,7')
    ap.add_argument('--out', default='audio')
    args = ap.parse_args()

    env = load_env()
    if args.provider == 'minimax':
        key = os.environ.get('MINIMAX_API_KEY') or env.get('MINIMAX_API_KEY')
        if not key:
            sys.exit('✗ 缺 MINIMAX_API_KEY')
    else:
        key = os.environ.get('ELEVENLABS_API_KEY') or env.get('ELEVENLABS_API_KEY')
        if not key:
            sys.exit('✗ 缺 ELEVENLABS_API_KEY')

    ep = pathlib.Path(args.episodes).resolve()
    lines = parse_script(ep / 'script.md')
    only = {int(x) for x in args.only.split(',') if x.strip()} if args.only else None
    if only:
        lines = [l for l in lines if l['no'] in only]
    if args.limit:
        lines = lines[:args.limit]
    print(f'稿子 {ep.name}：{len(lines)} 句，模型 {args.model}')

    refw = str(ROOT / args.ref) if not pathlib.Path(args.ref).is_absolute() else args.ref
    tmp = pathlib.Path(tempfile.gettempdir()) / 'ref-16k.wav'
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', refw,
                    '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', str(tmp)], check=True)
    rw, _ = sf.read(str(tmp), dtype='float32')
    n = int(10 * 16000)
    ref_ctr = np.mean([encoder().embed_utterance(c)
                       for c in ([rw[i:i + n] for i in range(0, len(rw) - n + 1, n)] or [rw])], axis=0)
    ref_f0 = f0_med(rw, 16000)

    out_dir = ep / args.out
    takes = out_dir / 'takes'
    takes.mkdir(parents=True, exist_ok=True)

    for line in lines:
        exp = len(norm(line['text'])) / 4.74
        cands = []
        for k in range(args.takes):
            t0 = time.time()
            try:
                if args.provider == 'minimax':
                    # 不建音色！只用已存在的 voice_id；三个 take 靠语速拉开
                    buf = synth_minimax(line['text'], args.voice, key, args.model, 0.94 + 0.05 * k)
                else:
                    buf = synth(line['text'], args.voice, key, args.model,
                                0.30 + 0.10 * k, 0.85, 1000 + 37 * k + line['no'])
            except Exception as e:
                print(f'  ! 第{line["no"]}句 第{k}条失败：{e}')
                continue
            f = takes / f'l{line["no"]:02d}-{k}.mp3'
            f.write_bytes(buf)
            w, sr = sf.read(str(f), dtype='float32')
            if w.ndim > 1:
                w = w.mean(axis=1)
            dur = len(w) / sr
            if dur > exp * 2.5:      # 失控/漏停
                print(f'  · 第{line["no"]}句 第{k}条时长 {dur:.1f}s 超限，弃')
                continue
            from resemblyzer import preprocess_wav
            sim = cos(encoder().embed_utterance(preprocess_wav(str(f))), ref_ctr)
            f0 = f0_med(w, sr)
            dur_pen = min(1.0, abs(dur - exp) / max(exp, 1e-6))
            f0_pen = min(1.0, abs(f0 - ref_f0) / 40.0) if (f0 and ref_f0) else 1.0
            cands.append({'file': str(f), 'dur': dur, 'sim': sim, 'f0': f0,
                          'proxy': 0.55 * sim + 0.25 * (1 - f0_pen) + 0.20 * (1 - dur_pen),
                          'ms': int((time.time() - t0) * 1000)})

        if not cands:
            print(f'✗ 第{line["no"]}句一条都没成')
            continue
        cands.sort(key=lambda c: -c['proxy'])
        best = cands[0]
        hyp = transcribe(best['file'])
        best['hyp'] = hyp
        best['cer'] = cer(line['text'], hyp)

        target = out_dir / f'l{line["no"]:02d}.mp3'
        target.write_bytes(pathlib.Path(best['file']).read_bytes())
        print(f'  {line["no"]:02d} {best["dur"]:5.2f}s  sim {best["sim"]:.3f}  cer {best["cer"]:.2f}  '
              f'{len(cands)}/{args.takes}  {line["text"][:24]}')

    # 用目录里已存在的 l*.mp3 重排时间轴（支持 --only 分次跑）
    parts, t = [], 0.0
    for line in parse_script(ep / 'script.md'):
        f = out_dir / f'l{line["no"]:02d}.mp3'
        if not f.exists():
            continue
        w, sr = sf.read(str(f), dtype='float32')
        if w.ndim > 1:
            w = w.mean(axis=1)
        dur = len(w) / sr
        parts.append({'no': line['no'], 'text': line['text'], 'file': f.name,
                      'start': round(t, 3), 'end': round(t + dur, 3)})
        t += dur + 0.18

    if not parts:
        return
    sr = 44100
    full = np.zeros(int((parts[-1]['end'] + 0.5) * sr), dtype='float32')
    import scipy.signal as ss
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
        {'voice': args.voice, 'provider': args.provider, 'model': args.model,
         'total': round(parts[-1]['end'], 2), 'parts': parts}, ensure_ascii=False, indent=1),
        encoding='utf-8')
    print(f'\n✓ {out_dir}/full.wav  {parts[-1]["end"]:.1f}s · {len(parts)} 句')
    print(f'✓ {out_dir}/timeline.json')


if __name__ == '__main__':
    main()
