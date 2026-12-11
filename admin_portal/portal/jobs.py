"""Build genuine Astro previews and publish explicit content-only Git commits."""

import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from contextlib import contextmanager
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from .content import fingerprint, repository, safe_path
from .models import Audit, Draft, Job, Upload


def command(args, cwd, log, timeout=300, env=None):
    """Run fixed argument arrays with a timeout, retaining diagnostics for editors."""
    with log.open("a") as output:
        output.write("\n$ " + " ".join(map(str, args)) + "\n")
        output.flush()
        subprocess.run(
            list(map(str, args)),
            cwd=cwd,
            stdout=output,
            stderr=subprocess.STDOUT,
            check=True,
            timeout=timeout,
            env=env,
        )


def start_job(kind, user):
    """Freeze drafts transactionally and start one durable worker process at a time."""
    if kind not in ("preview", "publish"):
        raise ValueError("Operación no válida.")
    with transaction.atomic():
        # Expire jobs abandoned after a process/server shutdown; builds have hard timeouts.
        Job.objects.filter(
            state__in=["queued", "running"],
            created_at__lt=timezone.now() - timezone.timedelta(minutes=30),
        ).update(
            state="failed",
            result={"error": "El proceso se interrumpió. Vuelve a intentarlo."},
            finished_at=timezone.now(),
        )
        if Job.objects.filter(state__in=["queued", "running"]).exists():
            raise ValueError("Ya hay una compilación en curso. Espera a que termine.")
        drafts = list(
            Draft.objects.values(
                "path", "document", "bodies", "base_hash", "version", "deleted"
            )
        )
        if (
            kind == "publish"
            and not drafts
            and not Upload.objects.filter(published=False).exists()
        ):
            raise ValueError("No hay cambios pendientes de publicar.")
        job = Job.objects.create(
            kind=kind,
            requested_by=user,
            snapshot={
                "drafts": drafts,
                "uploads": list(
                    Upload.objects.filter(published=False).values_list(
                        "path", flat=True
                    )
                ),
            },
        )
    # The worker survives the HTTP request and never receives credentials via arguments.
    log = settings.STATE / f"{job.id}.log"
    with log.open("w") as stream:
        subprocess.Popen(
            [
                sys.executable,
                str(settings.ROOT / "admin_portal/manage.py"),
                "run_job",
                str(job.id),
            ],
            cwd=settings.ROOT,
            stdout=stream,
            stderr=subprocess.STDOUT,
            start_new_session=True,
        )
    return job


def link_or_copy(source, destination):
    """Share immutable dependency inodes locally, falling back across filesystems."""
    try:
        os.link(source, destination)
    except OSError:
        shutil.copy2(source, destination)
    return destination


def copy_modules(destination):
    """Give Vite real in-root dependency paths and separate mutable build caches."""
    if destination.is_symlink():
        destination.unlink()
    if not destination.exists():
        shutil.copytree(
            settings.ROOT / "node_modules",
            destination,
            symlinks=True,
            copy_function=link_or_copy,
            ignore=shutil.ignore_patterns(".astro", ".vite", ".cache"),
        )


def prepare_copy(job, folder):
    """Copy source and assets to an isolated build folder and overlay frozen drafts."""
    base = repository()
    for name in ("src", "content", "public", "schemas", "scripts"):
        shutil.copytree(
            base / name,
            folder / name,
            ignore=shutil.ignore_patterns("__pycache__"),
            dirs_exist_ok=True,
        )
    for name in (
        "package.json",
        "package-lock.json",
        "astro.config.mjs",
        "tsconfig.json",
    ):
        shutil.copy2(base / name, folder / name)
    copy_modules(folder / "node_modules")
    # Never copy .env, Git credentials, the admin database or server configuration.
    apply_snapshot(job, folder, preview=job.kind == "preview")


def apply_snapshot(job, folder, preview=False):
    """Apply only approved content layouts and sanitized uploads to a workspace."""
    for item in job.snapshot["drafts"]:
        key, relative = safe_path(item["path"])
        path = folder / relative
        if item["deleted"]:
            if key == "blog":
                shutil.rmtree(path.parent, ignore_errors=True)
            else:
                path.unlink(missing_ok=True)
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(
            json.dumps(item["document"], ensure_ascii=False, indent=2) + "\n"
        )
        for lang, body in item["bodies"].items():
            if key != "blog" or lang not in ("en", "es"):
                raise ValueError("Cuerpo de artículo inválido.")
            (path.parent / (lang + ".mdx")).write_text(body)
    for path in job.snapshot["uploads"]:
        relative = Path(path.lstrip("/"))
        if relative.parent != Path("uploads/editorial") or relative.suffix != ".webp":
            raise ValueError("Ruta de imagen no válida.")
        destination = folder / "public" / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(settings.STATE / "uploads" / relative.name, destination)
    if preview:
        # Make unpublished articles viewable only inside this private, disposable build.
        for file in (folder / "content/blog").glob("*/metadata.json"):
            data = json.loads(file.read_text())
            if (
                data["status"] != "published"
                or (data.get("publishedAt") or "") > timezone.localdate().isoformat()
            ):
                data.update(
                    status="published", publishedAt=timezone.localdate().isoformat()
                )
                file.write_text(json.dumps(data, ensure_ascii=False))


def initialize_checkout(log):
    """Create a dedicated Git checkout; never commit into the developer's worktree."""
    checkout = settings.STATE / "repository"
    if (checkout / ".git").exists():
        return checkout
    branch = settings.CONTENT_BRANCH
    subprocess.run(
        ["git", "check-ref-format", "--branch", branch], check=True, capture_output=True
    )
    if checkout.exists():
        shutil.rmtree(checkout)
    command(
        ["git", "clone", "--no-hardlinks", settings.ROOT, checkout], settings.STATE, log
    )
    remote = (
        settings.GIT_REMOTE
        or subprocess.check_output(
            ["git", "remote", "get-url", "origin"], cwd=settings.ROOT, text=True
        ).strip()
    )
    from urllib.parse import urlparse

    if remote.startswith(("http://", "https://")) and (
        urlparse(remote).username or urlparse(remote).password
    ):
        raise ValueError(
            "Configura las credenciales de Git en el servidor; no las incluyas en la URL remota."
        )
    command(["git", "remote", "set-url", "origin", remote], checkout, log)
    # Reuse an existing editorial branch; authentication is provided by the host.
    result = subprocess.run(
        ["git", "ls-remote", "--heads", "origin", branch],
        cwd=checkout,
        capture_output=True,
        text=True,
        timeout=60,
        check=True,
    )
    if result.stdout.strip():
        command(["git", "fetch", "origin", branch], checkout, log)
        command(["git", "checkout", "-B", branch, "FETCH_HEAD"], checkout, log)
    else:
        command(["git", "checkout", "-B", branch], checkout, log)
    return checkout


@contextmanager
def protected_changes(job, checkout):
    """Restore touched source files after a failed build, preserving external imports."""
    before = subprocess.check_output(
        ["git", "rev-parse", "HEAD"], cwd=checkout, text=True
    ).strip()
    with tempfile.TemporaryDirectory(prefix="oeg-editorial-rollback-") as name:
        backup = Path(name)
        paths = []
        for item in job.snapshot["drafts"]:
            key, relative = safe_path(item["path"])
            paths.append(relative.parent if key == "blog" else relative)
        paths += [Path("public" + path) for path in job.snapshot["uploads"]]
        for relative in paths:
            source = checkout / relative
            destination = backup / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            if source.is_dir():
                shutil.copytree(source, destination)
            elif source.is_file():
                shutil.copy2(source, destination)
        try:
            yield
        except Exception:
            after = subprocess.check_output(
                ["git", "rev-parse", "HEAD"], cwd=checkout, text=True
            ).strip()
            if after == before:
                # No commit exists yet: undo only this operation, never git reset/clean imports.
                for relative in paths:
                    target = checkout / relative
                    if target.is_dir():
                        shutil.rmtree(target)
                    else:
                        target.unlink(missing_ok=True)
                    saved = backup / relative
                    target.parent.mkdir(parents=True, exist_ok=True)
                    if saved.is_dir():
                        shutil.copytree(saved, target)
                    elif saved.is_file():
                        shutil.copy2(saved, target)
                subprocess.run(
                    ["git", "restore", "--staged", "--", *map(str, paths)],
                    cwd=checkout,
                    capture_output=True,
                )
            raise


def publish(job, log):
    """Validate/build changes, commit explicit paths, and push without force or CI setup."""
    checkout = initialize_checkout(log)
    branch = settings.CONTENT_BRANCH
    copy_modules(checkout / "node_modules")
    # Failed pushes retain their commit; retries reuse it instead of discarding work.
    pending = settings.STATE / "pending-push.json"
    if pending.exists():
        previous = json.loads(pending.read_text())
        if previous.get("branch", branch) != branch:
            raise ValueError(
                "Hay un commit pendiente para otra rama. Restaura la configuración anterior antes de reintentar."
            )
        if (
            subprocess.check_output(
                ["git", "rev-parse", "HEAD"], cwd=checkout, text=True
            ).strip()
            != previous["commit"]
        ):
            raise ValueError(
                "El commit pendiente ya no coincide con HEAD. Revisa el checkout antes de enviar."
            )
        command(
            ["git", "push", "origin", f"HEAD:refs/heads/{branch}"],
            checkout,
            log,
            timeout=120,
        )
        finish_published(previous["drafts"], previous["uploads"])
        pending.unlink()
        return {"commit": previous["commit"], "branch": branch, "recovered": True}
    if subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=checkout).returncode:
        raise ValueError(
            "El checkout editorial tiene cambios preparados externamente. Revísalos antes de publicar."
        )
    # A non-fast-forward update aborts safely instead of overwriting another publisher.
    result = subprocess.run(
        ["git", "ls-remote", "--heads", "origin", branch],
        cwd=checkout,
        capture_output=True,
        text=True,
        check=True,
        timeout=60,
    )
    if result.stdout.strip():
        command(["git", "fetch", "origin", branch], checkout, log)
        command(["git", "merge", "--ff-only", "FETCH_HEAD"], checkout, log)
    for item in job.snapshot["drafts"]:
        if fingerprint(item["path"], checkout) != item["base_hash"]:
            raise ValueError(
                f"El archivo {item['path']} cambió desde que se editó. Revisa y vuelve a guardar el borrador."
            )
    with protected_changes(job, checkout):
        apply_snapshot(job, checkout)
        # Reject code execution in newly edited MDX; site imports remain untouched.
        validate_bodies(job, checkout, log)
        command(["npm", "run", "validate"], checkout, log)
        command(
            ["node", checkout / "node_modules/astro/bin/astro.mjs", "build"],
            checkout,
            log,
            timeout=600,
        )
        paths = []
        for item in job.snapshot["drafts"]:
            key, relative = safe_path(item["path"])
            paths.append(str(relative.parent if key == "blog" else relative))
        paths += ["public" + path for path in job.snapshot["uploads"]]
        command(["git", "add", "-A", "--", *paths], checkout, log)
        diff = subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=checkout)
        if diff.returncode == 0:
            finish_published(job.snapshot["drafts"], job.snapshot["uploads"])
            return {"branch": branch, "unchanged": True}
        if diff.returncode != 1:
            raise ValueError("No se pudo comprobar el cambio de Git.")
        author = job.requested_by
        name = author.get_full_name() or author.username if author else "OEG editor"
        email = author.email if author and author.email else "editor@oeg.invalid"
        # Git author options are separate arguments; editorial text never executes in a shell.
        command(
            [
                "git",
                "-c",
                f"user.name={name}",
                "-c",
                f"user.email={email}",
                "commit",
                "-m",
                f"content: publish {len(job.snapshot['drafts'])} records and {len(job.snapshot['uploads'])} images",
            ],
            checkout,
            log,
        )
        sha = subprocess.check_output(
            ["git", "rev-parse", "HEAD"], cwd=checkout, text=True
        ).strip()
        pending.write_text(
            json.dumps(
                {
                    "drafts": job.snapshot["drafts"],
                    "uploads": job.snapshot["uploads"],
                    "commit": sha,
                    "branch": branch,
                }
            )
        )
        command(
            ["git", "push", "origin", f"HEAD:refs/heads/{branch}"],
            checkout,
            log,
            timeout=120,
        )
        finish_published(job.snapshot["drafts"], job.snapshot["uploads"])
        pending.unlink()
        return {"commit": sha, "branch": branch}


def finish_published(drafts, uploads):
    """Clear only the exact draft revisions that were included in a successful push."""
    with transaction.atomic():
        for item in drafts:
            current = Draft.objects.filter(path=item["path"]).first()
            if current and current.version == item["version"]:
                current.delete()
            elif current:
                # Preserve edits saved during the build and advance their comparison base.
                current.base_hash = fingerprint(current.path)
                current.save(update_fields=["base_hash"])
        Upload.objects.filter(path__in=uploads).update(published=True)


def validate_bodies(job, folder, log):
    """Validate MDX as data before allowing any build to execute its compiled output."""
    for item in job.snapshot["drafts"]:
        if item["deleted"] or not item["bodies"]:
            continue
        for lang in ("en", "es"):
            command(
                [
                    "node",
                    settings.ROOT / "scripts/admin/validate_mdx.mjs",
                    folder / Path(item["path"]).parent / (lang + ".mdx"),
                ],
                settings.ROOT,
                log,
            )


def run_job(job_id):
    """Run one persisted request, retaining errors and build logs for the dashboard."""
    job = Job.objects.get(pk=job_id)
    if not Job.objects.filter(pk=job_id, state="queued").update(state="running"):
        return
    job.state = "running"
    log = settings.STATE / f"{job.id}.log"
    folder = settings.STATE / "previews" / str(job.id)
    try:
        if job.kind == "publish":
            result = publish(job, log)
        else:
            folder.mkdir(parents=True, exist_ok=True)
            prepare_copy(job, folder)
            validate_bodies(job, folder, log)
            command(["npm", "run", "validate"], folder, log)
            command(
                [
                    "node",
                    folder / "node_modules/astro/bin/astro.mjs",
                    "build",
                    "--base",
                    f"/preview/{job.id}",
                ],
                folder,
                log,
                timeout=600,
            )
            result = {"url": f"/preview/{job.id}/es/"}
        job.state = "succeeded"
        job.result = result
        Audit.objects.create(
            actor=job.requested_by, action=job.kind, target=str(job.id), detail=result
        )
    except Exception as error:
        job.state = "failed"
        job.result = {"error": str(error)}
    finally:
        job.finished_at = timezone.now()
        job.save(update_fields=["state", "result", "finished_at"])
        # Preview source and caches are disposable; retain only the served static output.
        if folder.exists():
            for path in folder.iterdir():
                if path.name != "dist":
                    if path.is_symlink() or path.is_file():
                        path.unlink()
                    else:
                        shutil.rmtree(path)
            # Keep the latest five builds to avoid unbounded disk usage.
            old = list(
                Job.objects.filter(kind="preview", state="succeeded")
                .order_by("-created_at")[5:]
                .values_list("id", flat=True)
            )
            for ident in old:
                shutil.rmtree(
                    settings.STATE / "previews" / str(ident), ignore_errors=True
                )
