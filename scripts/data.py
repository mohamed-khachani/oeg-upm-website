#!/usr/bin/env python3
"""Entry point usable from any working directory; no Python packages required."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / 'python'))
from oeg_data.cli import main

if __name__ == '__main__':
    raise SystemExit(main())
