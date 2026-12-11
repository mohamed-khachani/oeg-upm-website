"""Reflect saved drafts in an isolated local Astro workspace without Git writes or pushes."""

import fcntl
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
from django.conf import settings
from django.utils import timezone
from .content import repository, safe_path
from .jobs import copy_modules
from .models import Draft, Upload


def validate_bodies(path, bodies):
    """Reject executable/invalid MDX before a live development server can compile it."""
    kind, relative = safe_path(path)
    if kind != "blog":
        return
    with tempfile.TemporaryDirectory(prefix="mdx-check-", dir=settings.STATE) as name:
        folder = Path(name)
        # Raw code imports may reference reviewed files belonging to this post only.
        original = repository() / relative.parent
        if original.exists():
            for source in original.iterdir():
                if source.is_file() and source.suffix in (
                    ".py",
                    ".txt",
                    ".csv",
                    ".json",
                ):
                    shutil.copy2(source, folder / source.name)
        for lang, body in bodies.items():
            if lang not in ("en", "es"):
                raise ValueError("Idioma del artículo no válido.")
            target = folder / (lang + ".mdx")
            target.write_text(body)
            result = subprocess.run(
                [
                    "node",
                    str(settings.ROOT / "scripts/admin/validate_mdx.mjs"),
                    str(target),
                ],
                capture_output=True,
                text=True,
                cwd=settings.ROOT,
                timeout=20,
            )
            if result.returncode:
                raise ValueError(f"Artículo ({lang}): " + result.stderr.strip()[-900:])


def workspace():
    """Keep the local mirror outside both public files and either repository's Git tree."""
    return settings.STATE / "live/site"


def _files(folder, prefix):
    """Collect only project files; skip hidden caches, credentials and dependency trees."""
    output = {}
    if folder.exists():
        for file in folder.rglob("*"):
            relative = file.relative_to(folder)
            if file.is_file() and not any(
                part.startswith(".") or part in ("__pycache__", "node_modules")
                for part in relative.parts
            ):
                output[str(Path(prefix) / relative)] = file.read_bytes()
    return output


def _write_changed(path, data):
    """Write atomically and leave unchanged files untouched so HMR does not loop."""
    if path.exists() and path.read_bytes() == data:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name("." + path.name + ".local-tmp")
    temporary.write_bytes(data)
    temporary.replace(path)


def sync_local():
    """Overlay validated drafts and uploads, removing discarded edits from the mirror."""
    directory = settings.STATE / "live"
    directory.mkdir(parents=True, exist_ok=True)
    with (directory / "sync.lock").open("w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        base = repository()
        desired = {}
        # Source code follows the developer checkout; public data follows the editorial checkout.
        for name in ("src", "schemas", "scripts"):
            desired.update(_files(settings.ROOT / name, name))
        for name in ("content", "public"):
            desired.update(_files(base / name, name))
        for name in (
            "package.json",
            "package-lock.json",
            "astro.config.mjs",
            "tsconfig.json",
        ):
            desired[name] = (settings.ROOT / name).read_bytes()
        manifest_path = directory / "manifest.json"
        manifest = (
            json.loads(manifest_path.read_text())
            if manifest_path.exists()
            else {"files": [], "validated": {}}
        )
        validated = manifest.get("validated", {})
        for draft in Draft.objects.all():
            kind, relative = safe_path(draft.path)
            if draft.deleted:
                if kind == "blog":
                    for key in list(desired):
                        if key.startswith(str(relative.parent) + "/"):
                            desired.pop(key)
                else:
                    desired.pop(draft.path, None)
                continue
            if kind == "blog":
                digest = hashlib.sha256(
                    json.dumps(draft.bodies, sort_keys=True).encode()
                ).hexdigest()
                if validated.get(draft.path) != digest:
                    validate_bodies(draft.path, draft.bodies)
                    validated[draft.path] = digest
                for lang, body in draft.bodies.items():
                    desired[str(relative.parent / (lang + ".mdx"))] = body.encode()
            desired[draft.path] = (
                json.dumps(draft.document, ensure_ascii=False, indent=2) + "\n"
            ).encode()
        # Automatically generated/imported posts are untrusted too: check every changed body.
        for key in list(desired):
            if key.startswith("content/blog/") and key.endswith("/metadata.json"):
                relative = Path(key).parent
                bodies = {
                    lang: desired[str(relative / (lang + ".mdx"))].decode()
                    for lang in ("en", "es")
                    if str(relative / (lang + ".mdx")) in desired
                }
                if set(bodies) != {"en", "es"}:
                    raise ValueError(
                        f"Artículo incompleto en {key}: faltan versiones en español o inglés."
                    )
                digest = hashlib.sha256(
                    json.dumps(bodies, sort_keys=True).encode()
                ).hexdigest()
                if validated.get(key) != digest:
                    validate_bodies(key, bodies)
                    validated[key] = digest
        # Visibility is handled by Astro's dev-only flag; never rewrite publication dates.
        for upload in Upload.objects.all():
            source = settings.STATE / "uploads" / Path(upload.path).name
            if source.is_file():
                desired["public" + upload.path] = source.read_bytes()
        target = workspace()
        target.mkdir(parents=True, exist_ok=True)
        copy_modules(target / "node_modules")
        for key in manifest.get("files", []):
            if key not in desired:
                old = target / key
                if old.is_file():
                    old.unlink()
        for key, data in desired.items():
            _write_changed(target / key, data)
        _write_changed(
            manifest_path,
            json.dumps({"files": list(desired), "validated": validated}).encode(),
        )
        _write_changed(
            directory / "status.json",
            json.dumps(
                {"state": "ready", "updated_at": timezone.now().isoformat()}
            ).encode(),
        )
    return target
