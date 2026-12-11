"""Exercise private content edits, authentication, conflicts and publication isolation."""

import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.test import Client, TestCase, override_settings
from PIL import Image
from .content import (
    catalog,
    read_record,
    resolve_schema,
    safe_path,
    schema_for,
)
from .jobs import finish_published, start_job
from .models import Draft, Job, Membership, Role, Upload


class EditorialTests(TestCase):
    """Verify behavior that protects public files and editor permissions."""

    @classmethod
    def setUpTestData(cls):
        """Create a normal editor, keeping administrator privileges separate."""
        cls.user = get_user_model().objects.create_user(
            "editor", password="Editorial-test-2026!"
        )
        cls.role = Role.objects.get(name="Editor")
        Membership.objects.create(user=cls.user, role=cls.role)

    def setUp(self):
        """Authenticate a fresh client and select a real imported person."""
        self.client.force_login(self.user)
        self.path = next(r["path"] for r in catalog() if r["collection"] == "people")

    def post(self, url, data):
        """Send the same JSON requests emitted by the dashboard interface."""
        return self.client.post(url, json.dumps(data), content_type="application/json")

    def test_authentication_and_csrf(self):
        """Prevent anonymous API reads and session-authenticated requests without CSRF."""
        self.assertEqual(Client().get("/api/bootstrap").status_code, 401)
        self.assertEqual(Client().get("/login/").status_code, 200)
        self.assertEqual(self.client.get("/").status_code, 200)
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        self.assertEqual(
            client.post("/api/record", {}, content_type="application/json").status_code,
            403,
        )

    def test_draft_does_not_change_source_and_detects_conflicts(self):
        """Save staged edits separately and reject stale edits from another editor."""
        before = Path(self.path).read_bytes()
        record = read_record(self.path)
        record["document"]["description"]["es"] = (
            "Descripción revisada en el panel editorial."
        )
        response = self.post("/api/record", record)
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(Path(self.path).read_bytes(), before)
        self.assertEqual(Draft.objects.get(path=self.path).version, 1)
        self.assertEqual(self.post("/api/record", record).status_code, 409)

    def test_default_permissions_and_restricted_role(self):
        """Allow default content edits while enforcing custom restrictions on the server."""
        self.assertIn(
            "publish", self.client.get("/api/bootstrap").json()["user"]["permissions"]
        )
        self.role.permissions = []
        self.role.save()
        self.assertEqual(
            self.post("/api/record", read_record(self.path)).status_code, 403
        )
        self.assertEqual(self.post("/api/jobs", {"kind": "publish"}).status_code, 403)
        self.assertEqual(self.client.get("/api/users").status_code, 403)

    def test_schema_validation_and_path_safety(self):
        """Reject invalid bilingual records and path traversal before staging files."""
        for path in (
            "../package.json",
            "content/people/active/../../config/site.json",
            "content/people/active/a.txt",
        ):
            with self.assertRaises(ValueError):
                safe_path(path)
        record = read_record(self.path)
        record["document"]["title"] = {"es": "Sin inglés"}
        self.assertEqual(self.post("/api/record", record).status_code, 400)
        self.assertFalse(Draft.objects.exists())
        self.assertIn("properties", resolve_schema(schema_for(self.path)))

    def test_new_post_and_generated_draft_discovery(self):
        """Expose draft posts and provide new bilingual record templates."""
        response = self.client.get(
            "/api/new", {"collection": "blog", "id": "editorial-test"}
        )
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()["document"]["status"], "draft")
        self.assertEqual(set(response.json()["bodies"]), {"en", "es"})
        generated = response.json()
        Draft.objects.create(
            path=generated["path"],
            document=generated["document"],
            bodies=generated["bodies"],
            base_hash=generated["base_hash"],
        )
        self.assertTrue(
            any(r["collection"] == "blog" and r["status"] == "draft" for r in catalog())
        )

    def test_upload_sanitizes_and_preserves_alt(self):
        """Reencode uploads as WebP, retaining bilingual alternative descriptions."""
        with TemporaryDirectory() as state, override_settings(STATE=Path(state)):
            data = io.BytesIO()
            Image.new("RGB", (30, 20), "blue").save(data, "PNG")
            data.seek(0)
            data.name = "photo.png"
            response = self.client.post(
                "/api/media",
                {"image": data, "alt_es": "Imagen de prueba", "alt_en": "Test image"},
            )
            self.assertEqual(response.status_code, 200, response.content)
            upload = Upload.objects.get()
            self.assertEqual(upload.alt["en"], "Test image")
            self.assertEqual(
                self.client.get("/api/bootstrap").json()["pending_images"][0]["path"],
                upload.path,
            )
            with patch("admin_portal.portal.jobs.subprocess.Popen"):
                job = start_job("publish", self.user)
                self.assertEqual(job.snapshot["drafts"], [])
                self.assertEqual(job.snapshot["uploads"], [upload.path])
            with Image.open(Path(state) / "uploads" / Path(upload.path).name) as image:
                self.assertEqual(image.format, "WEBP")
            invalid = io.BytesIO(b"<script>bad</script>")
            invalid.name = "fake.png"
            self.assertEqual(
                self.client.post(
                    "/api/media", {"image": invalid, "alt_es": "x", "alt_en": "x"}
                ).status_code,
                400,
            )

    def test_snapshot_is_immutable_and_preview_is_private(self):
        """Freeze accepted revisions and prevent anonymous access to built drafts."""
        record = read_record(self.path)
        self.assertEqual(self.post("/api/record", record).status_code, 200)
        with (
            TemporaryDirectory() as state,
            override_settings(STATE=Path(state)),
            patch("admin_portal.portal.jobs.subprocess.Popen"),
        ):
            job = start_job("preview", self.user)
            draft = Draft.objects.get()
            draft.document["title"]["es"] = "Later edit"
            draft.version += 1
            draft.save()
            self.assertNotEqual(
                job.snapshot["drafts"][0]["document"]["title"]["es"], "Later edit"
            )
            with self.assertRaises(ValueError):
                start_job("publish", self.user)
            self.assertEqual(Client().get(f"/preview/{job.id}/").status_code, 401)

    def test_preview_asset_links_and_navigation_stay_private(self):
        """Preserve real styles while rewriting root links into the private build."""
        with TemporaryDirectory() as state, override_settings(STATE=Path(state)):
            job = Job.objects.create(
                kind="preview", state="succeeded", requested_by=self.user
            )
            folder = Path(state) / "previews" / str(job.id) / "dist/es"
            folder.mkdir(parents=True)
            (folder / "index.html").write_text(
                '<img src="/images/test.webp"><a href="/es/blog/">Blog</a><script src="/preview/'
                + str(job.id)
                + '/_astro/test.js"></script>'
            )
            response = self.client.get(f"/preview/{job.id}/es/")
            self.assertContains(response, f'src="/preview/{job.id}/images/test.webp"')
            self.assertContains(response, f'href="/preview/{job.id}/es/blog/"')
            self.assertContains(response, f'src="/preview/{job.id}/_astro/test.js"')

    def test_saved_draft_is_not_erased_by_an_older_publish(self):
        """Keep a revision saved while a frozen publication was building."""
        record = read_record(self.path)
        self.post("/api/record", record)
        draft = Draft.objects.get()
        draft.version = 2
        draft.save()
        finish_published([{"path": self.path, "version": 1}], [])
        self.assertEqual(Draft.objects.get().version, 2)

    def test_last_administrator_and_account_limit(self):
        """Preserve account recovery and enforce the team's maximum size."""
        admin = get_user_model().objects.create_superuser(
            "admin", password="Admin-test-2026!"
        )
        self.client.force_login(admin)
        response = self.post(
            "/api/users",
            {
                "id": admin.pk,
                "role": self.role.pk,
                "is_active": False,
                "is_superuser": False,
            },
        )
        self.assertEqual(response.status_code, 400, response.content)
        User = get_user_model()
        User.objects.bulk_create(
            [User(username=f"user{i}", password="!") for i in range(98)]
        )
        self.assertEqual(User.objects.count(), 100)
        response = self.post(
            "/api/users",
            {
                "username": "one-too-many",
                "role": self.role.pk,
                "password": "Editorial-test-2026!",
            },
        )
        self.assertEqual(response.status_code, 400, response.content)

    def test_archive_and_restore_are_paired_drafts(self):
        """Move people between active and archive without changing public source files."""
        response = self.post(
            "/api/move", {"path": self.path, "version": 0, "date": "2026-12-10"}
        )
        self.assertEqual(response.status_code, 200, response.content)
        destination = response.json()["path"]
        self.assertIn("/archive/", destination)
        self.assertTrue(Draft.objects.get(path=self.path).deleted)
        self.assertEqual(
            Draft.objects.get(path=destination).document["endDate"], "2026-12-10"
        )
        self.assertTrue(Path(self.path).is_file())

    def test_departure_date_defaults_to_today(self):
        """Use the Madrid calendar date when an archive request omits its date."""
        from datetime import date

        with patch(
            "admin_portal.portal.views.timezone.localdate",
            return_value=date(2026, 12, 11),
        ):
            response = self.post("/api/move", {"path": self.path, "version": 0})
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(
            Draft.objects.get(path=response.json()["path"]).document["endDate"],
            "2026-12-11",
        )

    def test_failed_build_restores_only_touched_content(self):
        """Roll back a failed overlay while preserving unrelated generated content."""
        import subprocess
        from .jobs import protected_changes
        from types import SimpleNamespace

        with TemporaryDirectory() as name:
            checkout = Path(name)
            subprocess.run(["git", "init", "-q", checkout], check=True)
            subprocess.run(
                [
                    "git",
                    "-c",
                    "user.name=Test",
                    "-c",
                    "user.email=test@oeg.invalid",
                    "commit",
                    "--allow-empty",
                    "-qm",
                    "Initial",
                ],
                cwd=checkout,
                check=True,
            )
            record = checkout / self.path
            record.parent.mkdir(parents=True)
            record.write_text("external import")
            other = record.parent / "unrelated.json"
            other.write_text("keep this generated record")
            job = SimpleNamespace(
                snapshot={"drafts": [{"path": self.path}], "uploads": []}
            )
            with self.assertRaises(ValueError):
                with protected_changes(job, checkout):
                    record.write_text("failed build changes")
                    raise ValueError("Build failed")
            self.assertEqual(record.read_text(), "external import")
            self.assertEqual(other.read_text(), "keep this generated record")
