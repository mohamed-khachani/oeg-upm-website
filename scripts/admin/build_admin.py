#!/usr/bin/env python3
"""Build the independent React portal and check its Django API backend."""

import subprocess
from environment import ROOT, PORTAL, prepare_environment


def main():
    """Prepare both projects without starting servers or requesting credentials."""
    python = prepare_environment()
    subprocess.run(["npm", "run", "build"], cwd=PORTAL, check=True)
    subprocess.run([python, PORTAL / "manage.py", "check"], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
