"""Prepare or watch the local website overlay without touching Git."""

import json
import signal
import time
from django.conf import settings
from django.core.management.base import BaseCommand
from admin_portal.portal.live import sync_local


class Command(BaseCommand):
    """Run the live overlay in the shared development process supervisor."""

    def add_arguments(self, parser):
        """Allow a one-time initial preparation before Astro starts."""
        parser.add_argument("--once", action="store_true")

    def handle(self, *args, **options):
        """Synchronize saved drafts and source edits until interrupted."""
        stopping = False

        def stop(number, frame):
            """Finish the current atomic synchronization before shutting down."""
            nonlocal stopping
            stopping = True

        signal.signal(signal.SIGTERM, stop)
        signal.signal(signal.SIGINT, stop)
        while not stopping:
            try:
                target = sync_local()
                if options["once"]:
                    self.stdout.write(str(target))
                    return
            except Exception as error:
                status = settings.STATE / "live/status.json"
                status.parent.mkdir(parents=True, exist_ok=True)
                status.write_text(json.dumps({"state": "error", "message": str(error)}))
                if options["once"]:
                    raise
                self.stderr.write("Vista local: " + str(error))
            for _ in range(5):
                if stopping:
                    break
                time.sleep(0.1)
