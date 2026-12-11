"""Execute a persisted build request in a separate process."""

from django.core.management.base import BaseCommand
from admin_portal.portal.jobs import run_job


class Command(BaseCommand):
    """Worker entry point used by the dashboard and recoverable from the terminal."""

    def add_arguments(self, parser):
        """Require the identifier of an existing queued job."""
        parser.add_argument("job_id")

    def handle(self, *args, **options):
        """Delegate execution to the shared, audited publishing service."""
        run_job(options["job_id"])
