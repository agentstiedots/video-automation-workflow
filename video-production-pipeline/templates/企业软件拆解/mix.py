"""Lower an aligned, already ducked music stem without changing the locked narration or picture."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess as sp
from tempfile import TemporaryDirectory

import soundfile as sf


def probe(file):
    return json.loads(sp.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
        "stream=codec_name,width,height,time_base,duration,nb_frames:"
        "chapter=start_time,end_time:chapter_tags=title:format_tags=title", "-of", "json", file
    ]))


def fingerprint(file):
    # Hash the encoded packets and timing, independent of the order of the audio chunks.
    packets = sp.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_packets",
        "-show_data_hash", "sha256", "-show_entries", "packet=pts,dts,duration,size,data_hash",
        "-of", "csv=p=0", file
    ])
    return hashlib.sha256(packets).hexdigest()


def run(*args):
    sp.run(["ffmpeg", "-nostdin", "-v", "error", "-n", *args], check=True)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("dry", type=Path, help="人声与拟音的立体声 WAV，尚未混入音乐")
    p.add_argument("bed", type=Path, help="等长的立体声配乐 WAV，已处理闪避")
    p.add_argument("--music-db", type=float, required=True, help="相对当前配乐分轨调整的 dB")
    p.add_argument("--master-db", type=float, default=0, help="沿用试听版总线增益，单位 dB")
    p.add_argument("--pair", nargs=2, action="append", type=Path, required=True, metavar=("原片", "新片"))
    a = p.parse_args()
    x, y = sf.info(a.dry), sf.info(a.bed)
    if (x.frames, x.samplerate, x.channels) != (y.frames, y.samplerate, y.channels) or x.channels != 2:
        p.error("两条分轨必须等长、同采样率、双声道")
    for src, dest in a.pair:
        if dest.exists() or dest.suffix.lower() != ".mp4":
            p.error(f"需要一个尚不存在的 MP4 文件名 {dest}")
        if abs(float(probe(src)["streams"][0]["duration"]) - x.duration) > 1 / x.samplerate:
            p.error(f"音画时长不匹配 {src}")
    graph = (f"[1:a]volume={a.music_db}dB[b];[0:a][b]amix=inputs=2:normalize=0,"
             f"volume={a.master_db}dB[a]")
    with TemporaryDirectory() as tmp:
        track = Path(tmp) / "track.m4a"
        run("-i", a.dry, "-i", a.bed, "-filter_complex", graph, "-map", "[a]",
            "-c:a", "aac", "-b:a", "288k", "-ar", "48000", track)
        for src, dest in a.pair:
            run("-i", src, "-i", track, "-map", "0:v:0", "-map", "1:a:0", "-map_metadata", "0",
                "-map_chapters", "0", "-c", "copy", "-movflags", "+faststart", dest)
            if probe(src) != probe(dest) or fingerprint(src) != fingerprint(dest):
                raise ValueError(f"画面或章节发生了变化 {dest}")
            print("画面、时序与章节一致", dest)


if __name__ == "__main__":
    main()
