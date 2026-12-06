#!/usr/bin/env python3
"""Copy a local image into public/media."""
import argparse
from pathlib import Path
import shutil
from content_utils import ROOT, run


def main():
    parser = argparse.ArgumentParser(description='Copy a local image into public/media.')
    parser.add_argument('image')
    parser.add_argument('--name', help='Optional filename for the copied image')
    args = parser.parse_args()
    source = Path(args.image)
    name = args.name or source.name
    if not source.is_file() or source.suffix.lower() not in ('.jpg', '.jpeg', '.png', '.webp', '.gif'):
        raise ValueError('Provide an existing JPG, PNG, WebP or GIF image')
    if Path(name).name != name or Path(name).suffix.lower() != source.suffix.lower():
        raise ValueError('The name must be a filename with the same extension')
    target = ROOT / 'public/media' / name
    target.parent.mkdir(parents=True, exist_ok=True)
    with source.open('rb') as src, target.open('xb') as dest:
        shutil.copyfileobj(src, dest)
    print(f'Image path for JSON: /media/{name}')


if __name__ == '__main__':
    run(main)
