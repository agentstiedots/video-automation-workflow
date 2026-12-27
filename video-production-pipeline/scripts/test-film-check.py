"""Run with python3 scripts/test-film-check.py. Fixtures are local and disposable."""

from pathlib import Path
import json
import subprocess
import sys
import tempfile
import unittest


CHECK = Path(__file__).with_name("film-check.py").resolve()
PLAN = {
    "fps": 10,
    "frames": 20,
    "beats": [{"start": 0, "end": 11, "watch": [10, 5, 80, 60]}, {"start": 11, "end": 20}],
}
SRT = "1\n00:00:00,000 --> 00:00:01,000\n上半\n\n2\n00:00:01,000 --> 00:00:02,000\n下半\n"


class FilmCheck(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)

    def movie(self, audio="sine=d=1:r=48000", pad=True, effect=""):
        cmd = ["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=white:s=160x90:r=10:d=2" + effect]
        if audio:
            cmd += ["-f", "lavfi", "-i", audio]
            if pad:
                cmd += ["-af", "apad=whole_dur=2"]
        subprocess.run(cmd + ["-c:v", "libx264", "-c:a", "aac", "样片.mp4"], cwd=self.folder, check=True)

    def check(self, ok, plan=None, captions=None):
        cmd = [sys.executable, str(CHECK), "样片.mp4", "--report", "review/report.json"]
        if plan:
            (self.folder / "plan.json").write_text(json.dumps(plan))
            cmd += ["--plan", "plan.json"]
        if captions:
            (self.folder / "旁白.srt").write_text(captions, encoding="utf-8-sig")
            cmd += ["--srt", "旁白.srt"]
        result = subprocess.run(cmd, cwd=self.folder, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0 if ok else 1, result.stdout + result.stderr)
        report = json.loads((self.folder / "review/report.json").read_text())
        self.assertEqual(report["ok"], ok)
        self.assertEqual(bool(report["errors"]), not ok)
        return report

    def test_still_is_advisory(self):
        self.movie()
        report = self.check(True, PLAN, SRT)
        self.assertEqual((report["frames"], report["subtitle_count"]), (20, 2))
        self.assertTrue(report["motion"][0]["static"])
        self.assertTrue(report["warnings"])
        self.assertTrue(report["silence"])
        self.assertTrue(-30 < report["lufs"] < -10)
        self.assertTrue(-30 < report["true_peak_dbtp"] < -10)
        self.check(True)

    def test_watch_isolation_and_jump(self):
        self.movie(effect=",drawbox=x=100:y=0:w=60:h=90:t=fill:color=black:enable='gte(n,5)'")
        self.assertTrue(self.check(True, PLAN)["motion"][0]["static"])
        self.assertIn(5, self.check(True)["motion"][0]["jumps"])

    def test_plan(self):
        self.movie()
        for bad in [
            {"fps": 24},
            {"width": 1920, "height": 1080},
            {"width": 160, "height": 100},
            {"frames": 21},
            {"beats": [{"start": 1, "end": 20}]},
            {"frames": 19, "beats": [{"start": 0, "end": 19}]},
            {"beats": [{"start": 0, "end": 20, "watch": [150, 0, 20, 5]}]},
        ]:
            with self.subTest(bad=bad):
                self.check(False, PLAN | bad)

    def test_captions(self):
        self.movie()
        for bad in [
            SRT.replace("01,000 -->", "00,800 -->"),
            SRT.replace("\n\n", "\n"),
            SRT.replace("02,000", "02,300"),
            SRT.replace("02,000", "00,000"),
            "bad",
        ]:
            with self.subTest(bad=bad):
                self.check(False, captions=bad)

    def test_no_audio(self):
        self.movie(audio=None)
        self.check(False)

    def test_short_audio(self):
        self.movie(pad=False)
        self.check(False)

    def test_silent_audio(self):
        self.movie("anullsrc=r=48000:d=2")
        self.check(False)

    def test_unreadable(self):
        (self.folder / "样片.mp4").write_bytes(b"not media")
        self.check(False)


if __name__ == "__main__":
    unittest.main()
