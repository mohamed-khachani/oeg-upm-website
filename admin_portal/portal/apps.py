"""Initialize SQLite for short concurrent writes by the editorial team."""

from django.apps import AppConfig
from django.db.backends.signals import connection_created


def configure_sqlite(sender, connection, **kwargs):
    """Use WAL so dashboard reads need not block background publishing writes."""
    if connection.vendor == "sqlite":
        with connection.cursor() as cursor:
            cursor.execute("PRAGMA journal_mode=WAL")


class PortalConfig(AppConfig):
    """Register database initialization for the private content application."""

    name = "admin_portal.portal"

    def ready(self):
        """Attach the database signal once per application process."""
        connection_created.connect(configure_sqlite, dispatch_uid="oeg_sqlite_wal")
