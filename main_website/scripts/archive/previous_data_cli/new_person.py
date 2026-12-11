#!/usr/bin/env python3
"""Convenience command: python3 scripts/new_person.py ID [creation options]."""
import sys
from data import main

if __name__ == '__main__':
    raise SystemExit(main(['new', *sys.argv[1:]], fixed_type='person'))
