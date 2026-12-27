#!/usr/bin/env python3
"""说话人相似度打分：克隆出来的声音，有多像原始样本。

做法：用 resemblyzer 的 d-vector 说话人编码器，把「参考录音」按 10 秒一格
切成若干段各自编码，再把待测音频同样切格编码，算余弦相似度。

为什么要切格：整条音频只出一个向量会把时长差混进来；按格统计能给出
「最好的一格 / 中位数 / 最差的一格」，克隆的稳定性看得见。

用法：
  python3 voice/score-similarity.py voice/src/ref-16k.wav a.mp3 b.mp3
  python3 voice/score-similarity.py --json voice/src/ref-16k.wav a.mp3
"""
import sys
import json
import statistics

import numpy as np
from resemblyzer import VoiceEncoder, preprocess_wav

WIN = 10.0        # 每格秒数
MIN_WIN = 3.0     # 短于这个秒数的尾巴直接丢掉


def chunks(path, win=WIN):
    wav = preprocess_wav(path)          # 16k mono float32
    sr = 16000
    n = int(win * sr)
    out = []
    for i in range(0, len(wav) - n + 1, n):
        out.append(wav[i:i + n])
    if len(wav) >= int(MIN_WIN * sr):
        tail = wav[len(out) * n:]
        if len(tail) >= int(MIN_WIN * sr):
            out.append(tail)
    if not out:
        out = [wav]
    return out


def cos(a, b):
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))


def main(argv):
    as_json = '--json' in argv
    argv = [a for a in argv if a != '--json']
    if len(argv) < 2:
        print(__doc__)
        return 2
    ref_path, targets = argv[0], argv[1:]

    enc = VoiceEncoder('cpu')
    ref_embs = [enc.embed_utterance(c) for c in chunks(ref_path)]
    ref_ctr = np.mean(ref_embs, axis=0)
    # 人对自己的稳定性：参考样本内部每一格相对平均向量的相似度
    self_sim = [cos(e, ref_ctr) for e in ref_embs]

    rows = []
    for t in targets:
        embs = [enc.embed_utterance(c) for c in chunks(t)]
        sims = [cos(e, ref_ctr) for e in embs]
        rows.append({
            'file': t,
            'n': len(embs),
            'median': round(statistics.median(sims), 4),
            'max': round(max(sims), 4),
            'min': round(min(sims), 4),
            'mean': round(statistics.fmean(sims), 4),
            'per': [round(s, 3) for s in sims],
        })

    result = {
        'reference': ref_path,
        'ref_chunks': len(ref_embs),
        'ref_self_similarity': {
            'median': round(statistics.median(self_sim), 4),
            'min': round(min(self_sim), 4),
        },
        'targets': rows,
        'note': '1.0 = 同一个人；0.75 以下基本能听出不是本人；0.85 以上算像',
    }

    if as_json:
        print(json.dumps(result, ensure_ascii=False, indent=1))
        return 0

    print(f"\n参考 {ref_path}   {len(ref_embs)} 格，本人内部一致性 "
          f"中位 {result['ref_self_similarity']['median']} 最低 {result['ref_self_similarity']['min']}")
    print(f"{'文件':<40} {'格数':>4} {'中位':>7} {'最好':>7} {'最差':>7}")
    print('-' * 72)
    for r in rows:
        print(f"{r['file'][-40:]:<40} {r['n']:>4} {r['median']:>7.3f} {r['max']:>7.3f} {r['min']:>7.3f}")
    print()
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
