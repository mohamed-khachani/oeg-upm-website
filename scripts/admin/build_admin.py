#!/usr/bin/env python3
"""Compile and check the private dashboard without starting it or requesting credentials."""

import subprocess
from environment import ROOT, prepare_environment


def main():
    """Prepare dependencies, bundle CodeMirror and validate the Django application."""
    python = prepare_environment()
    subprocess.run(["npm", "run", "admin:assets"], cwd=ROOT, check=True)
    subprocess.run(
        [python, ROOT / "admin_portal/manage.py", "check"], cwd=ROOT, check=True
    )


if __name__ == "__main__":
    main()
