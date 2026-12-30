"""Preview one or more studio pages without overwriting a local or published build."""
import argparse
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from build import load, render
from studios import TRACKS, page
from studios.materials import practice, worksheets


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('tracks', nargs='+', choices=TRACKS)
    args = cli.parse_args()
    out = ROOT / '.artifacts' / 'studios' / 'local'
    out.mkdir(parents=True, exist_ok=True)
    template = load('page.html')
    logo = template[template.index('<a class="logo"'):template.index('<nav id="nav"')]
    for track in args.tracks:
        data = page(track, load, render, logo, practice(track))
        dest = out / (track + '.html')
        dest.write_bytes(data)
        print(dest.relative_to(ROOT), len(data), 'bytes,', len(worksheets(track)), 'worksheets')


if __name__ == '__main__':
    main()
