#!/usr/bin/env python3
"""Export icons from the approved emblem. Requires Inkscape and ImageMagick."""
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "emblem-colour.svg"
OUTPUT = ROOT / "exports"

def main():
    for tool in ("inkscape", "convert"):
        if not shutil.which(tool):
            raise SystemExit(f"Required export tool missing: {tool}")
    OUTPUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        stage = Path(temporary)
        for size in (16, 32, 48, 180, 192, 512):
            target = stage / f"icon-{size}.png"
            subprocess.run(["inkscape", str(SOURCE), "--export-type=png",
                            f"--export-filename={target}", f"--export-width={size}",
                            f"--export-height={size}"], check=True, capture_output=True)
        subprocess.run(["convert", *(str(stage / f"icon-{n}.png") for n in (16, 32, 48)),
                        str(stage / "favicon.ico")], check=True, capture_output=True)
        for item in stage.iterdir():
            shutil.copy2(item, OUTPUT / item.name)
    shutil.copy2(SOURCE, OUTPUT / "favicon.svg")
    print(f"Exported SVG, ICO and six PNG sizes to {OUTPUT}")

if __name__ == "__main__":
    main()
