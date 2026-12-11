#!/usr/bin/env python3
"""Compile a private, exact Astro preview from saved dashboard drafts.

Usage: ../admin_portal/.venv/bin/python scripts/admin/preview_content.py USERNAME
The generated pages are accessible only through an authenticated dashboard session.
"""

import argparse
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT.parent))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "admin_portal.settings")


def main():
    """Queue the same isolated preview build used by the dashboard editor."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("username")
    args = parser.parse_args()
    import django

    django.setup()
    from django.contrib.auth import get_user_model
    from admin_portal.portal.jobs import start_job
    from admin_portal.portal.views import permissions

    user = get_user_model().objects.get(username=args.username, is_active=True)
    if "edit" not in permissions(user):
        raise SystemExit("This account does not have editing permission.")
    job = start_job("preview", user)
    print(f"Preview queued: {job.id}. Follow its progress in OEG Studio.")


if __name__ == "__main__":
    main()
