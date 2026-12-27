from hashlib import sha256
from pathlib import Path
import json
import subprocess
import argparse

import numpy as np
from scipy.io.wavfile import write

root = Path(__file__).resolve().parent.parent
public = root / 'Remotion' / 'public'
review = root / '整片联审'
tracks = review / '分轨'
fps = 24
rate = 48000
base = root / '刘大胆｜把有意思的 AI 跑一遍-整片审阅.mp4'
insert = review / '工具与回包-正片插段.mp4'
replay = review / '同任务复跑-新版.mp4'
replay_start, replay_end = 2010, 2290
output = root / '刘大胆｜把有意思的 AI 跑一遍-整片联审.mp4'
start, old_end, old_total = 1459, 1823, 2672
new_length = 524
shift = new_length - (old_end - start)
total = old_total + shift
old_samples = old_total * (rate // fps)
new_samples = total * (rate // fps)
cut_sample = old_end * (rate // fps)
gap_samples = shift * (rate // fps)
locked_cut = public / 'approved-paper-cut.mp4'
approved_hash = '9894e5994a3b6bbb065465625b5272bbfb1e886d33bd0d5c2e72a70226ce90fa'


def ff(*args):
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', *map(str, args)], check=True)


def audio(path, channels):
    args = ['ffmpeg', '-nostdin', '-v', 'error', '-i', str(path), '-ar', str(rate),
            '-ac', str(channels), '-f', 'f32le', '-']
    data = subprocess.check_output(args)
    return np.frombuffer(data, dtype='<f4').reshape(-1, channels)


def frames(path):
    args = ['ffprobe', '-v', 'error', '-select_streams', 'v:0',
            '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', str(path)]
    return int(subprocess.check_output(args, text=True).split(',')[0])


def save_track(name, samples):
    path = tracks / name
    write(path, rate, np.round(np.clip(samples, -1, 1) * 32767).astype(np.int16))
    return path


def add_gap(samples, channels):
    padded = np.zeros((old_samples, channels), np.float32)
    padded[:len(samples)] = samples
    return np.concatenate((padded[:cut_sample], np.zeros((gap_samples, channels), np.float32),
                           padded[cut_sample:]), axis=0)


def prepare_audio():
    voice = add_gap(audio(public / 'voice.wav', 1), 1)
    existing_fx = audio(public / 'ui.wav', 2).copy()
    existing_fx[start * (rate // fps):cut_sample] = 0
    effects = add_gap(existing_fx, 2)
    generator = np.random.default_rng(1943)
    cues = [
        (1591, '过滤无关工具', 0.09, 0.045, 582),
        (1658, '运行查单', 0.085, 0.035, 720),
        (1825, '手压键面', 0.135, 0.058, 244),
        (1857, '事件日志纸卡', 0.36, 0.026, 210),
        (1876, '客户历史纸卡', 0.36, 0.025, 198),
        (1895, '订单明细纸卡', 0.41, 0.027, 183),
        (1921, '铅笔圈注', 0.52, 0.017, 590),
        (2275, '按下同任务复跑', 0.105, 0.040, 420),
        (2308, '重读会话退出', 0.27, 0.018, 202),
        (2325, '重复查单退出', 0.27, 0.018, 196),
    ]
    for frame, _, duration, gain, freq in cues:
        clock = np.arange(round(duration * rate)) / rate
        raw = generator.normal(size=clock.size)
        texture = np.convolve(raw, [0.16, 0.34, 0.34, 0.16], mode='same')
        if duration < .2:
            envelope = (1 - np.exp(-clock * 950)) * np.exp(-clock * 31)
            tone = np.sin(2 * np.pi * freq * clock) * .62 + texture * .42
        else:
            envelope = np.sin(np.pi * clock / duration)**1.4
            tone = texture * (.65 + .35 * np.sin(2 * np.pi * (freq / 17) * clock))
        sample = frame * (rate // fps)
        effects[sample:sample+clock.size] += (tone*envelope*gain)[:, None] * np.array([1.00, .81])
    music = audio(root.parent / '制作' / 'score.wav', 2)[:new_samples].copy()
    assert len(music) == new_samples
    clock = np.arange(new_samples) / rate
    video_end = total / fps
    fade = np.minimum(np.clip((clock - 2.85) / 1.1, 0, 1), np.clip((video_end - clock) / 1.45, 0, 1))
    music *= (fade * .69)[:, None]
    music[(clock > 53.7) & (clock < 55.2)] *= .46
    # Ease the music up during the silent proof of the press, leaving the paper foley in front.
    swell = np.minimum(np.clip((clock - 76.0) / .85, 0, 1), np.clip((82.55 - clock) / .8, 0, 1))
    music *= (1 + .16 * swell)[:, None]
    vocal = save_track('定稿旁白-延展停顿.wav', voice)
    score = save_track('原配乐-整片.wav', music)
    foley = save_track('拟音-整片.wav', effects)
    mixed = tracks / '定版混音.wav'
    ff('-y', '-i', vocal, '-i', score, '-i', foley,
       '-filter_complex', '[0:a]pan=stereo|c0=c0|c1=c0[v];[v][1:a][2:a]amix=inputs=3:duration=shortest:normalize=0,'
       'loudnorm=I=-16:TP=-2.8:LRA=7,aresample=48000[a]',
       '-map', '[a]', '-ar', rate, '-c:a', 'pcm_s16le', mixed)
    cue_records = [{'frame': f, 'at': round(f / fps, 3), 'action': action} for f, action, *_ in cues]
    (review / '段落与拟音时间轴.json').write_text(json.dumps({
        'fps': fps, 'insertStart': start, 'acceptedStart': start+310, 'acceptedEnd': start+new_length,
        'originalFollowingScene': old_end, 'newFollowingScene': old_end+shift,
        'followingSceneShiftFrames': shift, 'totalFrames': total,
        'replayStart': replay_start + shift, 'replayEnd': replay_end + shift,
        'acceptedSourceSha256': approved_hash, 'foley': cue_records,
    }, ensure_ascii=False, indent=2) + '\n')
    return mixed


def stamp(t):
    n = round(t * 1000)
    return f'{n // 3600000:02d}:{n // 60000 % 60:02d}:{n // 1000 % 60:02d},{n % 1000:03d}'


def subtitles():
    data = json.loads((public.parent / 'cues.json').read_text())
    timed = []
    for i, (a, b, text) in enumerate(data, 1):
        offset = shift / fps if a >= 75.905 else 0
        timed.append(f'{i}\n{stamp(a+offset)} --> {stamp(b+offset)}\n{text}\n')
    (review / '刘大胆-整片联审.srt').write_text('\n'.join(timed))


def assemble(mixed):
    assert frames(base) == old_total
    assert frames(insert) == new_length
    assert sha256(locked_cut.read_bytes()).hexdigest() == approved_hash
    assert frames(replay) == replay_end - replay_start
    graph = (
        f'[0:v]split=3[p][q][r];[p]trim=end_frame={start},setpts=PTS-STARTPTS[v0];'
        f'[1:v]setpts=PTS-STARTPTS[v1];[q]trim=start_frame={old_end}:end_frame={replay_start},'
        f'setpts=PTS-STARTPTS[v2];[3:v]setpts=PTS-STARTPTS[v3];'
        f'[r]trim=start_frame={replay_end}:end_frame={old_total},setpts=PTS-STARTPTS[v4];'
        '[v0][v1][v2][v3][v4]concat=n=5:v=1:a=0[cut]'
    )
    overlays = [
        ('开场定位', 99, 66, 126, 381),
        ('协作转场', 1983, 73, 740, 36),
    ]
    extra_inputs = []
    last = 'cut'
    for index, (name, first, count, x, y) in enumerate(overlays):
        extra_inputs.extend(['-framerate', str(fps), '-i', review / (name + '.png')])
        new = 'v' if index == len(overlays) - 1 else f'overlap{index}'
        graph += (f';[{index+4}:v]format=rgba,loop=loop={count-1}:size=1:start=0,'
                  f'setpts=N/({fps}*TB),fade=t=in:s=0:n=7:alpha=1,'
                  f'fade=t=out:s={count-9}:n=8:alpha=1,setpts=PTS+{first}/{fps}/TB[m{index}]'
                  f';[{last}][m{index}]overlay=x={x}:y={y}:eof_action=pass:repeatlast=0[{new}]')
        last = new
    ff('-y', '-i', base, '-i', insert, '-i', mixed, '-i', replay, *extra_inputs, '-filter_complex', graph,
       '-map', '[v]', '-map', '2:a:0', '-r', fps, '-c:v', 'libx264', '-preset', 'fast', '-crf', '16',
       '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
       '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', output)
    assert frames(output) == total


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Assemble the confirmed motion sample into the introduction.')
    parser.add_argument('--audio-only', action='store_true')
    parser.add_argument('--reuse-audio', action='store_true')
    args = parser.parse_args()
    tracks.mkdir(parents=True, exist_ok=True)
    mixed = tracks / '定版混音.wav' if args.reuse_audio else prepare_audio()
    subtitles()
    if not args.audio_only:
        assemble(mixed)
