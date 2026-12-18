"""Build the standalone RailTrace HTML with Python's standard library."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SCRIPTS = (
    "ui", "catalog", "files", "indexer", "profile", "workspace", "map",
    "inspector", "manual", "links", "guide", "meter", "probes", "knowledge", "coach",
)


def read(name):
    return (ROOT / "src" / name).read_text(encoding="utf-8")


def build():
    layout = read("layout.html")
    script = "\n".join(read(name + ".js") for name in SCRIPTS)
    page = layout.replace("/*STYLE*/", read("styles.css") + read("v3.css")).replace("/*APP*/", script)
    output = ROOT / "dist" / "index.html"
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(page.encode("utf-8"))


if __name__ == "__main__":
    build()
