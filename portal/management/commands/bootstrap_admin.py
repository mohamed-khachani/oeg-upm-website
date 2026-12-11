"""Create the initial administrator interactively, with no shared default password."""

import sys
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    """Invite the first account only; later accounts are managed through the panel."""

    def handle(self, *args, **options):
        """Prompt for an administrator when the installation has no users yet."""
        if get_user_model().objects.exists():
            return
        if not sys.stdin.isatty():
            raise CommandError(
                "Crea la cuenta inicial: .admin-venv/bin/python admin_portal/manage.py createsuperuser"
            )
        call_command("createsuperuser")
