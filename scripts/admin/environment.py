"""Shared local setup for the web/panel launchers; credentials stay outside Git."""

from pathlib import Path
import json
import subprocess
import venv

ROOT = Path(__file__).resolve().parents[2]


def prepare_environment():
    """Install missing Node/Python dependencies and return the isolated Python executable."""
    package = json.loads((ROOT / "package.json").read_text())
    dependencies = {
        **package.get("dependencies", {}),
        **package.get("devDependencies", {}),
    }
    if any(
        not (ROOT / "node_modules" / name / "package.json").is_file()
        for name in dependencies
    ):
        subprocess.run(["npm", "ci"], cwd=ROOT, check=True)
    python = ROOT / ".admin-venv/bin/python"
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
            cwd=ROOT,
            check=True,
        )
    return python


def initialize_database(python):
    """Apply migrations and interactively create the administrator only when needed."""
    manage = ROOT / "admin_portal/manage.py"
    subprocess.run([python, manage, "migrate", "--noinput"], cwd=ROOT, check=True)
    subprocess.run([python, manage, "bootstrap_admin"], cwd=ROOT, check=True)
