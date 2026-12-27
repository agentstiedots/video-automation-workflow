#!/usr/bin/env python3
"""声音指纹：不看相似度，先看「像不像同一个人在说话」。

相似度（d-vector）只能告诉你音色接近；真正让人听出「这不是他」的，
通常是另外三个东西：音高、语速、停顿。

  f0_med    音高中位数（Hz）。用户录音 105Hz = 男声中低音区
  f0_sd     音高起伏。太平 = 念稿，太大 = 演
  rate      语速（汉字/秒，用 ASR 结果算）
  pause     句中停顿比例

用法：python3 voice/fingerprint.py ref.wav a.mp3 b.mp3
"""
import sys
import json
import subprocess
import tempfile
import pathlib

import numpy as np
import soundfile as sf


def load_mono16k(path):
    tmp = pathlib.Path(tempfile.gettempdir()) / 'fp-tmp.wav'
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', str(path),
                    '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', str(tmp)], check=True)
    w, sr = sf.read(tmp, dtype='float32')
    return w, sr


def f0_track(w, sr, fmin=60, fmax=400):
    frame, hop = 1024, 256
    n = 1 + (len(w) - frame) // hop
    if n <= 0:
        return np.array([])
    win = np.hanning(frame).astype('float32')
    lo, hi = int(sr / fmax), int(sr / fmin)
    out = []
    for i in range(n):
        x = w[i * hop:i * hop + frame] * win
        rms = float(np.sqrt((x ** 2).mean()))
        if rms < 1e-3:            # 静音
            out.append(np.nan)
            continue
        x = x - x.mean()
        ac = np.correlate(x, x, mode='full')[frame - 1:]
        if ac[0] <= 0:
            out.append(np.nan)
            continue
        seg = ac[lo:min(hi, len(ac))]
        if len(seg) == 0:
            out.append(np.nan)
            continue
        peak = int(np.argmax(seg)) + lo
        if ac[peak] / ac[0] < 0.3:   # 清音
            out.append(np.nan)
            continue
        out.append(sr / peak)
    return np.array(out)


def stats(path, text_chars=None):
    w, sr = load_mono16k(path)
    dur = len(w) / sr
    f0 = f0_track(w, sr)
    voiced = f0[~np.isnan(f0)]
    rms = np.sqrt((w ** 2).mean())

    # 停顿：200ms 窗能量低于语音中位数 20dB 视为静音
    win = int(0.02 * sr)
    e = np.array([np.sqrt((w[i:i + win] ** 2).mean()) for i in range(0, len(w) - win, win)])
    db = 20 * np.log10(e + 1e-9)
    speech_lvl = np.percentile(db, 80)
    sil = db < speech_lvl - 20
    # 只算句中静音（首尾各去 0.3s）
    pad = int(0.3 / 0.02)
    body = sil[pad:len(sil) - pad] if len(sil) > 2 * pad else sil
    speech_time = float((~body).sum() * 0.02)

    return {
        'file': str(path),
        'dur': round(dur, 2),
        'f0_med': round(float(np.median(voiced)), 1) if voiced.size else None,
        'f0_sd': round(float(np.std(voiced)), 1) if voiced.size else None,
        'f0_p10': round(float(np.percentile(voiced, 10)), 1) if voiced.size else None,
        'f0_p90': round(float(np.percentile(voiced, 90)), 1) if voiced.size else None,
        'voiced_ratio': round(float(voiced.size / len(f0)), 3) if len(f0) else None,
        'speech_time': round(speech_time, 2),
        'silence_ratio': round(1 - speech_time / max(dur, 1e-6), 3),
        'rms_db': round(float(20 * np.log10(rms + 1e-9)), 1),
        'rate': round(text_chars / speech_time, 2) if text_chars else None,
    }


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    ref = stats(argv[0])
    print(f"\n{'文件':<34}{'时长':>7}{'F0中位':>8}{'F0起伏':>8}{'有声比':>8}{'静音比':>8}{'语速':>7}")
    print('-' * 82)
    for p in argv:
        s = stats(p)
        rate = f"{s['rate']:.2f}" if s['rate'] else '—'
        print(f"{pathlib.Path(s['file']).name[-34:]:<34}{s['dur']:>7.1f}"
              f"{str(s['f0_med']):>8}{str(s['f0_sd']):>8}{str(s['voiced_ratio']):>8}"
              f"{s['silence_ratio']:>8}{rate:>7}")
    print()
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
