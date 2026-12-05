#!/usr/bin/env python3
"""Build a local comparison sheet from exported candidate and library SVGs."""

import argparse
from base64 import b64encode
from html import escape
from pathlib import Path


def directory(value):
    path = Path(value)
    if not path.is_dir():
        raise argparse.ArgumentTypeError(f"directory not found: {path}")
    return path


def gallery(title, folder):
    icons = sorted(
        path for path in folder.rglob("*")
        if path.is_file() and path.suffix.lower() == ".svg"
    )
    figures = []
    for path in icons:
        label = escape(path.relative_to(folder).as_posix())
        source = b64encode(path.read_bytes()).decode("ascii")
        figures.append(
            f'<figure><img src="data:image/svg+xml;base64,{source}" alt="">'
            f"<figcaption>{label}</figcaption></figure>"
        )
    contents = "".join(figures) or "<p>No SVG files found.</p>"
    return f'<section><h2>{title} ({len(icons)})</h2><div class="grid">{contents}</div></section>'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--candidates", required=True, type=directory, help="directory of exported candidate SVGs")
    parser.add_argument("--library", required=True, type=directory, help="directory of existing library SVGs")
    parser.add_argument("--out", required=True, type=Path, help="path to a new HTML file")
    options = parser.parse_args()

    try:
        html = """<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>SVG icon comparison</title>
<style>
  body { margin: 24px; font: 14px system-ui, sans-serif; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); gap: 12px; }
  figure { margin: 0; padding: 12px; border: 1px solid #ddd; border-radius: 6px; text-align: center; }
  img { display: block; width: 48px; height: 48px; margin: 0 auto 8px; object-fit: contain; }
  figcaption { overflow-wrap: anywhere; }
</style>
<h1>SVG icon comparison</h1>
"""
        html += gallery("Design candidates", options.candidates)
        html += gallery("Library icons", options.library)
        with options.out.open("x", encoding="utf-8") as output:
            output.write(html + "\n</html>\n")
    except OSError as error:
        parser.exit(1, f"{error}\n")
    print(options.out)


if __name__ == "__main__":
    main()
