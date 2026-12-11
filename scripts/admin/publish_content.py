#!/usr/bin/env python3
"""Validate, build, commit and push saved dashboard drafts without a CI/CD pipeline.

Usage: ../admin_portal/.venv/bin/python scripts/admin/publish_content.py USERNAME
Credentials come from the host's Git setup, never from browser requests.
"""

import argparse
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT.parent))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "admin_portal.settings")


def main():
    """Publish the same frozen draft snapshot used by the dashboard button."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("username")
    args = parser.parse_args()
    import django

    django.setup()
    from django.contrib.auth import get_user_model
    from admin_portal.portal.jobs import start_job
    from admin_portal.portal.views import permissions

    user = get_user_model().objects.get(username=args.username, is_active=True)
    if "publish" not in permissions(user):
        raise SystemExit("This account does not have publication permission.")
    job = start_job("publish", user)
    print(f"Publication queued: {job.id}. Follow its progress in OEG Studio.")


if __name__ == "__main__":
    main()
