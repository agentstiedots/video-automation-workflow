from pathlib import Path

base = Path(__file__).resolve().parent
out = base.parents[2] / "output/liu-dadan-work-habits"
out.mkdir(parents=True, exist_ok=True)
doc = (base / "report.html").read_text()
for slot, name in [
    ("<!-- @license -->", "LICENSE"),
    ("/* @vangle-css */", "tangle.css"),
    ("/* @vangle-js */", "tangle.js"),
]:
    text = (base / "vangle" / name).read_text()
    if name == "LICENSE":
        text = "<!-- vangle 0.4.0  https://github.com/koaning/vangle\n" + text + "-->"
    doc = doc.replace(slot, text.replace("</script>", r"<\/script>"))
(out / "年会预算.html").write_text(doc)
