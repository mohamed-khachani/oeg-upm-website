"""Seed editorial roles with equal, unrestricted content capabilities."""

from django.db import migrations


def create_roles(apps, schema_editor):
    """Create recognizable roles without assigning arbitrary restrictions to editors."""
    Role = apps.get_model("portal", "Role")
    for name in ("Editor", "Responsable editorial", "Colaborador"):
        Role.objects.get_or_create(
            name=name, defaults={"permissions": ["edit", "delete", "upload", "publish"]}
        )


class Migration(migrations.Migration):
    """Add default roles without altering any pre-existing accounts or permissions."""

    dependencies = [("portal", "0001_initial")]
    operations = [migrations.RunPython(create_roles, migrations.RunPython.noop)]
