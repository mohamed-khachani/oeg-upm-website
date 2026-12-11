"""Serve the dashboard with Waitress; loopback is the safe local default."""

from django.core.management.base import BaseCommand
import os
from django.core.wsgi import get_wsgi_application
from waitress import serve


class Command(BaseCommand):
    """Expose the private Django application without the development server."""

    def add_arguments(self, parser):
        """Accept deployment host and port without enabling public binding by default."""
        parser.add_argument("--host", default="127.0.0.1")
        parser.add_argument("--port", type=int, default=8001)

    def handle(self, *args, **options):
        """Run a bounded worker pool suitable for a small editorial team."""
        proxy = os.environ.get("OEG_ADMIN_TRUST_PROXY")
        extra = (
            {"trusted_proxy": proxy, "trusted_proxy_headers": {"x-forwarded-proto"}}
            if proxy
            else {}
        )
        serve(
            get_wsgi_application(),
            host=options["host"],
            port=options["port"],
            threads=6,
            max_request_body_size=12 * 1024 * 1024,
            expose_tracebacks=False,
            **extra,
        )
