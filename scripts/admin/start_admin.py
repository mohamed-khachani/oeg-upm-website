#!/usr/bin/env python3
"""Start only OEG Studio, preparing its assets and initial administrator when needed.

Usage: python3 scripts/admin/start_admin.py [--port 8001]
Use ./run.sh start or ./run.sh dev to run the public website as well.
"""

import argparse
import os
import subprocess
from environment import ROOT, initialize_database, prepare_environment


def main():
    """Reuse shared setup before serving the private dashboard with Waitress."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8001)
    args = parser.parse_args()
    python = prepare_environment()
    subprocess.run(["npm", "run", "admin:assets"], cwd=ROOT, check=True)
    initialize_database(python)
    print(f"OEG Studio: http://127.0.0.1:{args.port}", flush=True)
    os.execv(
        str(python),
        [
            str(python),
            str(ROOT / "admin_portal/manage.py"),
            "serve_admin",
            "--port",
            str(args.port),
        ],
    )


if __name__ == "__main__":
    main()
