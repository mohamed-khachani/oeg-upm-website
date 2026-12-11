"""Editorial drafts, roles, audit history and asynchronous build jobs."""

import uuid
from django.conf import settings
from django.db import models


def content_permissions():
    """Give every new editorial role all content operations by default."""
    return ["edit", "delete", "upload", "publish"]


class Role(models.Model):
    """A named, editable set of content capabilities shared by several users."""

    name = models.CharField(max_length=60, unique=True)
    permissions = models.JSONField(default=content_permissions)


class Membership(models.Model):
    """Keep editorial roles separate from administrator account privileges."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    role = models.ForeignKey(Role, on_delete=models.PROTECT)


class Draft(models.Model):
    """Stage one record and both article bodies without changing the public files."""

    path = models.CharField(max_length=350, unique=True)
    document = models.JSONField()
    bodies = models.JSONField(default=dict)
    base_hash = models.CharField(max_length=64)
    version = models.PositiveIntegerField(default=1)
    deleted = models.BooleanField(default=False)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL
    )
    updated_at = models.DateTimeField(auto_now=True)


class Upload(models.Model):
    """Track sanitized image files and bilingual alternative descriptions."""

    path = models.CharField(max_length=350, unique=True)
    name = models.CharField(max_length=200)
    alt = models.JSONField(default=dict)
    published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class Audit(models.Model):
    """Record who changed content, accounts, roles or publication state."""

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL
    )
    action = models.CharField(max_length=50)
    target = models.CharField(max_length=350)
    detail = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)


class Job(models.Model):
    """Persist a frozen preview or publication request and its final outcome."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kind = models.CharField(max_length=12)
    state = models.CharField(max_length=20, default="queued")
    snapshot = models.JSONField(default=dict)
    result = models.JSONField(default=dict)
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL
    )
    created_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True)


class LoginAttempt(models.Model):
    """Store expiring authentication throttles without retaining raw IP addresses."""

    key = models.CharField(max_length=64, unique=True)
    failures = models.PositiveIntegerField(default=0)
    started_at = models.DateTimeField()
