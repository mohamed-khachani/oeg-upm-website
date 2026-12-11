#!/usr/bin/env python3
"""Start OEG Studio locally, creating its isolated environment on the first run.

Usage: python3 scripts/admin/start_admin.py [--port 8001]
The first run asks for the initial administrator; passwords are never saved in Git.
"""

import argparse
import os
from pathlib import Path
import subprocess
import venv

ROOT = Path(__file__).resolve().parents[2]


def main():
    """Prepare dependencies and the database, then serve the private dashboard."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8001)
    args = parser.parse_args()
    python = ROOT / ".admin-venv/bin/python"
    # Keep Django dependencies separate from system Python and existing data scripts.
    if not python.exists():
        venv.create(ROOT / ".admin-venv", with_pip=True)
    check = subprocess.run(
        [python, "-c", "import django,PIL,jsonschema,waitress"], capture_output=True
    )
    if check.returncode:
        subprocess.run(
            [
                python,
                "-m",
                "pip",
                "install",
                "-r",
                ROOT / "admin_portal/requirements.txt",
            ],
            check=True,
            cwd=ROOT,
        )
    subprocess.run(["npm", "run", "admin:assets"], check=True, cwd=ROOT)
    manage = ROOT / "admin_portal/manage.py"
    subprocess.run([python, manage, "migrate", "--noinput"], check=True, cwd=ROOT)
    # Bootstrap is interactive only when no account exists; no default password is shipped.
    subprocess.run([python, manage, "bootstrap_admin"], check=True, cwd=ROOT)
    print(f"OEG Studio: http://127.0.0.1:{args.port}", flush=True)
    os.execv(
        str(python), [str(python), str(manage), "serve_admin", "--port", str(args.port)]
    )


if __name__ == "__main__":
    main()
