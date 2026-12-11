"""Shared local setup for the web/panel launchers; credentials stay outside Git."""

from pathlib import Path
import json
import subprocess
import venv

ROOT = Path(__file__).resolve().parents[2]
PORTAL = ROOT.parent / "admin_portal"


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
    portal_package = json.loads((PORTAL / "package.json").read_text())
    portal_dependencies = {
        **portal_package.get("dependencies", {}),
        **portal_package.get("devDependencies", {}),
    }
    if any(
        not (PORTAL / "node_modules" / name / "package.json").is_file()
        for name in portal_dependencies
    ):
        subprocess.run(["npm", "ci"], cwd=PORTAL, check=True)
    python = PORTAL / ".venv/bin/python"
    if not python.exists():
        venv.create(PORTAL / ".venv", with_pip=True)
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
                PORTAL / "requirements.txt",
            ],
            cwd=ROOT,
            check=True,
        )
    return python


def initialize_database(python):
    """Apply migrations and interactively create the administrator only when needed."""
    manage = PORTAL / "manage.py"
    subprocess.run([python, manage, "migrate", "--noinput"], cwd=ROOT, check=True)
    subprocess.run([python, manage, "bootstrap_admin"], cwd=ROOT, check=True)
