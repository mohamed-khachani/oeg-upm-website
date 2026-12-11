"""Authenticated JSON endpoints and the editorial dashboard shell."""

from functools import wraps
import hashlib
import json
from pathlib import Path
import uuid
from django.conf import settings
from django.contrib.auth import authenticate, login, logout, get_user_model
from django.contrib.auth.decorators import login_required
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError, ObjectDoesNotExist
from django.db import transaction, IntegrityError
from django.http import FileResponse, HttpResponse, JsonResponse
from django.shortcuts import redirect, render
from django.middleware.csrf import get_token
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_POST
from PIL import Image, ImageOps, UnidentifiedImageError
from .content import (
    COLLECTIONS,
    catalog,
    fingerprint,
    read_record,
    repository,
    resolve_schema,
    safe_path,
    schema_for,
    validate_record,
)
from .jobs import start_job
from .models import (
    Audit,
    Draft,
    Job,
    LoginAttempt,
    Membership,
    Role,
    Upload,
    content_permissions,
)


def permissions(user):
    """Resolve effective server-enforced capabilities, with full content access by default."""
    if user.is_superuser:
        return content_permissions()
    membership = Membership.objects.filter(user=user).select_related("role").first()
    return membership.role.permissions if membership else content_permissions()


def endpoint(capability=None, administrator=False):
    """Require authentication and capability checks while returning useful JSON errors."""

    def decorate(view):
        """Wrap one private endpoint with consistent authorization and input handling."""

        @wraps(view)
        def wrapped(request, *args, **kwargs):
            """Reject unauthenticated callers and translate expected validation failures."""
            if not request.user.is_authenticated:
                return JsonResponse(
                    {"error": "Inicia sesión para continuar."}, status=401
                )
            if administrator and not request.user.is_superuser:
                return JsonResponse(
                    {"error": "Solo los administradores gestionan cuentas y roles."},
                    status=403,
                )
            if (
                capability
                and request.method != "GET"
                and capability not in permissions(request.user)
            ):
                return JsonResponse(
                    {"error": "Tu rol no permite esta operación."}, status=403
                )
            try:
                return view(request, *args, **kwargs)
            except (
                ValueError,
                KeyError,
                ValidationError,
                ObjectDoesNotExist,
                IntegrityError,
                Image.DecompressionBombError,
            ) as error:
                return JsonResponse({"error": str(error)}, status=400)

        return wrapped

    return decorate


def payload(request):
    """Decode an object payload, rejecting malformed JSON before it reaches services."""
    data = json.loads(request.body)
    if not isinstance(data, dict):
        raise ValueError("Se esperaba un objeto JSON.")
    return data


@ensure_csrf_cookie
def login_page(request):
    """Authenticate invited users with CSRF protection and a persistent login throttle."""
    if request.user.is_authenticated:
        return redirect("/")
    error = ""
    if request.method == "POST":
        username = request.POST.get("username", "")[:150]
        # Do not trust spoofable forwarded IP headers from arbitrary clients.
        key = hashlib.sha256(
            (request.META.get("REMOTE_ADDR", "") + "|" + username.casefold()).encode()
        ).hexdigest()
        now = timezone.now()
        with transaction.atomic():
            attempt, _ = LoginAttempt.objects.get_or_create(
                key=key, defaults={"started_at": now}
            )
            if attempt.started_at < now - timezone.timedelta(minutes=15):
                attempt.failures = 0
                attempt.started_at = now
            locked = attempt.failures >= 10
            user = (
                None
                if locked
                else authenticate(
                    request,
                    username=username,
                    password=request.POST.get("password", ""),
                )
            )
            if user is None:
                attempt.failures += 1
                attempt.save()
        if locked:
            error = (
                "Demasiados intentos. Espera 15 minutos antes de volver a intentarlo."
            )
        elif user is None:
            error = "El usuario o la contraseña no son correctos."
        else:
            LoginAttempt.objects.filter(key=key).delete()
            login(request, user)
            if request.headers.get("X-Requested-With") == "XMLHttpRequest":
                return JsonResponse({"ok": True, "csrf": get_token(request)})
            return redirect("/")
    if request.headers.get("X-Requested-With") == "XMLHttpRequest":
        return JsonResponse({"error": error or "Inicia sesión."}, status=401)
    return studio_shell(request)


@require_POST
def logout_view(request):
    """End the editor session using a CSRF-protected POST request."""
    logout(request)
    return redirect("/login/")


@login_required
@ensure_csrf_cookie
def dashboard(request):
    """Render the custom administration interface without exposing session secrets."""
    return studio_shell(request)


@endpoint()
def bootstrap(request):
    """Return the content catalog, effective permissions and recent editorial activity."""
    return JsonResponse(
        {
            "user": {
                "id": request.user.id,
                "name": request.user.get_full_name() or request.user.username,
                "admin": request.user.is_superuser,
                "permissions": permissions(request.user),
            },
            "collections": [
                {"key": key, "label": value[0]} for key, value in COLLECTIONS.items()
            ],
            "records": catalog(),
            "pending_images": list(
                Upload.objects.filter(published=False).values("path", "name", "alt")
            ),
            "branch": settings.CONTENT_BRANCH,
            "local_preview": {
                "enabled": settings.LOCAL_PREVIEW,
                "url": settings.LOCAL_PREVIEW_URL,
            },
            "jobs": list(
                Job.objects.order_by("-created_at").values(
                    "id", "kind", "state", "result", "created_at"
                )[:12]
            ),
            "activity": list(
                Audit.objects.select_related("actor")
                .order_by("-created_at")
                .values("action", "target", "created_at", "actor__username")[:15]
            ),
        }
    )


@endpoint("edit")
def record(request):
    """Read, save or discard one versioned draft without modifying published files."""
    if request.method == "GET":
        path = request.GET["path"]
        result = read_record(path)
        result["schema"] = resolve_schema(schema_for(path))
        return JsonResponse(result)
    if request.method not in ("POST", "DELETE"):
        return JsonResponse({"error": "Método no permitido."}, status=405)
    data = payload(request)
    path = data["path"]
    safe_path(path)
    with transaction.atomic():
        draft = Draft.objects.filter(path=path).first()
        version = draft.version if draft else 0
        if data.get("version") != version:
            return JsonResponse(
                {
                    "error": "Otra persona ha editado este registro. Recarga antes de guardar."
                },
                status=409,
            )
        if request.method == "DELETE":
            if draft:
                draft.delete()
            Audit.objects.create(actor=request.user, action="discard", target=path)
            return JsonResponse({"ok": True})
        deleted = data.get("deleted", False)
        if deleted and "delete" not in permissions(request.user):
            return JsonResponse(
                {"error": "Tu rol no permite eliminar contenido."}, status=403
            )
        document = data["document"]
        bodies = data.get("bodies", {})
        if not isinstance(bodies, dict):
            raise ValueError("Cuerpos de artículo inválidos.")
        if not deleted:
            validate_record(path, document, bodies)
            if bodies:
                from .live import validate_bodies

                validate_bodies(path, bodies)
        # Retain the original fingerprint across several draft saves.
        base_hash = draft.base_hash if draft else data.get("base_hash")
        if base_hash != fingerprint(path):
            return JsonResponse(
                {
                    "error": "Los archivos base han cambiado. Descarta este borrador y vuelve a abrir el registro."
                },
                status=409,
            )
        Draft.objects.update_or_create(
            path=path,
            defaults={
                "document": document,
                "bodies": bodies,
                "version": version + 1,
                "base_hash": base_hash,
                "deleted": bool(deleted),
                "updated_by": request.user,
            },
        )
        Audit.objects.create(
            actor=request.user, action="delete" if deleted else "save", target=path
        )
    return JsonResponse({"ok": True, "version": version + 1})


@endpoint()
def new_record(request):
    """Provide an empty schema-driven record for a supported collection and identifier."""
    key = request.GET["collection"]
    ident = request.GET["id"]
    import re

    if (
        key not in COLLECTIONS
        or key in ("config", "translations")
        or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9-]*", ident)
    ):
        raise ValueError("Selecciona una colección y un identificador válido.")
    folder = COLLECTIONS[key][1]
    path = (
        f"content/{folder}/{ident}/metadata.json"
        if key == "blog"
        else f"content/{folder}/{ident}.json"
    )
    if (repository() / path).exists() or Draft.objects.filter(path=path).exists():
        raise ValueError("Ya existe un registro con esta ruta.")
    schema = resolve_schema(schema_for(path))
    return JsonResponse(
        {
            "path": path,
            "schema": schema,
            "document": {
                "schemaVersion": 1,
                "id": ident,
                "slug": ident,
                "source": "https://oeg.fi.upm.es",
                "featured": False,
                **({"status": "draft", "publishedAt": None} if key == "blog" else {}),
            },
            "bodies": {"en": "", "es": ""} if key == "blog" else {},
            "version": 0,
            "base_hash": fingerprint(path),
            "deleted": False,
        }
    )


@endpoint("upload")
def media(request):
    """List existing assets or sanitize and stage a newly uploaded editorial image."""
    if request.method == "GET":
        pending = {item.path: item for item in Upload.objects.all()}
        images = {}
        descriptions = {}

        def collect_media(value):
            """Recover actual credits/alt text for known editorial assets instead of inventing them."""
            if isinstance(value, dict):
                if isinstance(value.get("src"), str):
                    descriptions[value["src"]] = value
                for child in value.values():
                    collect_media(child)
            elif isinstance(value, list):
                for child in value:
                    collect_media(child)

        collect_media(read_record("content/config/media.json")["document"])
        for path in (repository() / "public").rglob("*"):
            if (
                path.suffix.lower()
                in (".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg")
                and path.is_file()
            ):
                relative = "/" + str(path.relative_to(repository() / "public"))
                images[relative] = {
                    **descriptions.get(relative, {}),
                    "path": relative,
                    "name": path.name,
                    "alt": descriptions.get(relative, {}).get("alt", {}),
                    "pending": False,
                }
        for path, item in pending.items():
            images[path] = {
                "path": path,
                "name": item.name,
                "alt": item.alt,
                "pending": not item.published,
            }
        return JsonResponse({"images": list(images.values())})
    if request.method != "POST":
        return JsonResponse({"error": "Método no permitido."}, status=405)
    file = request.FILES.get("image")
    if not file or file.size > 10 * 1024 * 1024:
        raise ValueError("Selecciona una imagen de hasta 10 MB.")
    alt = {
        "es": request.POST.get("alt_es", "").strip(),
        "en": request.POST.get("alt_en", "").strip(),
    }
    if not all(alt.values()):
        raise ValueError("Añade el texto alternativo en ambos idiomas.")
    try:
        Image.MAX_IMAGE_PIXELS = 24_000_000
        image = Image.open(file)
        if (
            image.format not in ("JPEG", "PNG", "WEBP", "GIF", "AVIF")
            or image.width * image.height > 24_000_000
        ):
            raise ValueError("Formato o dimensiones de imagen no admitidos.")
        image = ImageOps.exif_transpose(image)
        image.thumbnail((2560, 2560))
        image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
        name = uuid.uuid4().hex + ".webp"
        folder = settings.STATE / "uploads"
        folder.mkdir(exist_ok=True)
        image.save(folder / name, "WEBP", quality=88)
    except (UnidentifiedImageError, OSError) as error:
        raise ValueError("El archivo no es una imagen válida.") from error
    path = "/uploads/editorial/" + name
    Upload.objects.create(path=path, name=Path(file.name).name[:200], alt=alt)
    Audit.objects.create(actor=request.user, action="upload", target=path)
    return JsonResponse({"path": path, "alt": alt, "name": file.name})


@endpoint()
def media_file(request):
    """Serve authenticated image assets while preventing arbitrary filesystem access."""
    value = request.GET.get("path", "")
    if not value.startswith("/") or ".." in Path(value).parts:
        return HttpResponse(status=404)
    relative = Path(value.lstrip("/"))
    path = repository() / "public" / relative
    if (
        relative.parent == Path("uploads/editorial")
        and (settings.STATE / "uploads" / relative.name).exists()
    ):
        path = settings.STATE / "uploads" / relative.name
    if (
        path.suffix.lower()
        not in (".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg")
        or not path.is_file()
        or path.is_symlink()
    ):
        return HttpResponse(status=404)
    response = FileResponse(path.open("rb"))
    response["Content-Security-Policy"] = "default-src 'none'; sandbox"
    return response


@endpoint()
def jobs(request):
    """Queue exact Astro previews or explicit Git publications and expose build progress."""
    if request.method == "GET":
        job = Job.objects.filter(pk=request.GET.get("id")).first()
        if not job:
            raise ValueError("Compilación no encontrada.")
        log = settings.STATE / f"{job.id}.log"
        return JsonResponse(
            {
                "id": str(job.id),
                "state": job.state,
                "kind": job.kind,
                "result": job.result,
                "log": log.read_text(errors="replace")[-16000:] if log.exists() else "",
            }
        )
    if request.method != "POST":
        return JsonResponse({"error": "Método no permitido."}, status=405)
    kind = payload(request).get("kind")
    required = "publish" if kind == "publish" else "edit"
    if required not in permissions(request.user):
        return JsonResponse({"error": "Tu rol no permite esta operación."}, status=403)
    job = start_job(kind, request.user)
    return JsonResponse({"id": str(job.id), "state": job.state}, status=202)


@endpoint()
def preview_file(request, job_id, path=""):
    """Serve only completed private builds with the exact website styling and scripts."""
    job = Job.objects.filter(pk=job_id, kind="preview", state="succeeded").first()
    if not job:
        return HttpResponse("Vista previa no disponible.", status=404)
    root = settings.STATE / "previews" / str(job_id) / "dist"
    target = (root / path).resolve()
    if not target.is_relative_to(root.resolve()):
        return HttpResponse(status=404)
    if target.is_dir():
        target = target / "index.html"
    if not target.is_file():
        return HttpResponse(status=404)
    if target.suffix == ".html":
        import re

        text = target.read_text()
        # Existing site links use absolute public paths; keep navigation inside this build.
        text = re.sub(
            r'((?:href|src|poster)=")[/](?!preview/|/)', rf"\1/preview/{job_id}/", text
        )
        response = HttpResponse(text)
    else:
        response = FileResponse(target.open("rb"))
    response["Cache-Control"] = "private, no-store"
    response["X-Robots-Tag"] = "noindex, nofollow"
    return response


@endpoint(administrator=True)
def users(request):
    """Manage at most 100 invited accounts, protecting the final active administrator."""
    User = get_user_model()
    if request.method == "GET":
        return JsonResponse(
            {
                "users": list(
                    User.objects.order_by("username").values(
                        "id",
                        "username",
                        "first_name",
                        "email",
                        "is_active",
                        "is_superuser",
                        "membership__role_id",
                    )
                ),
                "roles": list(Role.objects.values("id", "name", "permissions")),
            }
        )
    if request.method != "POST":
        return JsonResponse({"error": "Método no permitido."}, status=405)
    data = payload(request)
    with transaction.atomic():
        user = User.objects.filter(pk=data.get("id")).first()
        if not user:
            if User.objects.count() >= 100:
                raise ValueError("Se ha alcanzado el límite de 100 cuentas.")
            if User.objects.filter(username=data["username"]).exists():
                raise ValueError("Este nombre de usuario ya existe.")
            user = User(username=data["username"])
        active = bool(data.get("is_active", True))
        admin = bool(data.get("is_superuser", False))
        if (
            user.pk
            and user.is_superuser
            and (not active or not admin)
            and not User.objects.filter(is_superuser=True, is_active=True)
            .exclude(pk=user.pk)
            .exists()
        ):
            raise ValueError("Debe quedar al menos un administrador activo.")
        user.first_name = data.get("name", "")[:150]
        user.email = data.get("email", "")
        user.is_active = active
        user.is_superuser = admin
        password = data.get("password", "")
        if password:
            validate_password(password, user)
            user.set_password(password)
        elif not user.pk:
            raise ValueError("La nueva cuenta necesita una contraseña.")
        user.full_clean(exclude=["last_login", "date_joined"])
        user.save()
        role = Role.objects.get(pk=data["role"])
        Membership.objects.update_or_create(user=user, defaults={"role": role})
        Audit.objects.create(actor=request.user, action="account", target=user.username)
    return JsonResponse({"ok": True})


@endpoint(administrator=True)
def roles(request):
    """Create or update reusable roles; content permissions start enabled for everyone."""
    if request.method != "POST":
        return JsonResponse({"error": "Método no permitido."}, status=405)
    data = payload(request)
    allowed = data.get("permissions", content_permissions())
    if not isinstance(allowed, list) or set(allowed) - set(content_permissions()):
        raise ValueError("Permisos no válidos.")
    role = Role.objects.filter(pk=data.get("id")).first() or Role()
    role.name = data["name"].strip()
    role.permissions = allowed
    role.full_clean()
    role.save()
    Audit.objects.create(
        actor=request.user,
        action="role",
        target=role.name,
        detail={"permissions": allowed},
    )
    return JsonResponse({"ok": True})


@endpoint("edit")
def move_record(request):
    """Stage an atomic archive/restore move for a person or opportunity."""
    if request.method != "POST":
        return JsonResponse({"error": "Método no permitido."}, status=405)
    if "delete" not in permissions(request.user):
        return JsonResponse({"error": "Tu rol no permite mover contenido."}, status=403)
    data = payload(request)
    path = data["path"]
    key, relative = safe_path(path)
    if key not in (
        "people",
        "people-archive",
        "opportunities",
        "opportunities-archive",
    ):
        raise ValueError("Esta colección no tiene archivo histórico.")
    archived = "-archive" in key
    target = (
        str(relative).replace("/archive/", "/active/")
        if archived
        else str(relative).replace("/active/", "/archive/")
    )
    with transaction.atomic():
        current = read_record(path)
        if data.get("version") != current["version"]:
            return JsonResponse(
                {"error": "El registro cambió. Vuelve a abrirlo."}, status=409
            )
        if (
            Draft.objects.filter(path=target).exists()
            or (repository() / target).exists()
        ):
            raise ValueError("El destino ya contiene un registro con este ID.")
        document = json.loads(json.dumps(current["document"]))
        if key.startswith("people"):
            from datetime import date

            document["endDate"] = (
                None
                if archived
                else date.fromisoformat(
                    data.get("date") or timezone.localdate().isoformat()
                ).isoformat()
            )
            document["membershipStatus"] = "current" if archived else "former"
        else:
            document["status"] = "open" if archived else "closed"
        # The paired deletion is visible to duplicate checking inside this transaction.
        Draft.objects.update_or_create(
            path=path,
            defaults={
                "document": current["document"],
                "bodies": current["bodies"],
                "base_hash": current["base_hash"],
                "version": current["version"] + 1,
                "deleted": True,
                "updated_by": request.user,
            },
        )
        validate_record(target, document, current["bodies"])
        Draft.objects.create(
            path=target,
            document=document,
            bodies=current["bodies"],
            base_hash=fingerprint(target),
            updated_by=request.user,
        )
        Audit.objects.create(
            actor=request.user,
            action="restore" if archived else "archive",
            target=path,
            detail={"destination": target},
        )
    return JsonResponse({"path": target})


def studio_shell(request):
    """Serve the independent React build or connect to its Vite development server."""
    entry = ""
    styles = []
    if not settings.FRONTEND_DEV_URL:
        manifest = settings.PORTAL_ROOT / "dist/.vite/manifest.json"
        if manifest.is_file():
            asset = json.loads(manifest.read_text()).get("frontend/main.tsx", {})
            entry = asset.get("file", "")
            styles = asset.get("css", [])
        else:
            return HttpResponse(
                "Compila el portal con npm --prefix admin_portal run build, o usa ./dev.sh.",
                status=503,
            )
    get_token(request)
    return render(
        request,
        "studio.html",
        {"entry": entry, "styles": styles, "vite_url": settings.FRONTEND_DEV_URL},
    )


def frontend_asset(request, path):
    """Serve only bundled React assets, without exposing frontend source or config files."""
    directory = (settings.PORTAL_ROOT / "dist/assets").resolve()
    file = (directory / path).resolve()
    if not file.is_relative_to(directory) or not file.is_file():
        return HttpResponse(status=404)
    return FileResponse(file.open("rb"))


@endpoint("edit")
def parse_article(request):
    """Return editable MDX blocks as JSON, retaining imports and original source text."""
    if request.method != "POST":
        return JsonResponse({"error": "Método no permitido."}, status=405)
    import subprocess

    data = payload(request)
    source = data.get("source", "")
    if not isinstance(source, str) or len(source) > 2_000_000:
        raise ValueError("El artículo no puede superar 2 MB.")
    result = subprocess.run(
        ["node", str(settings.PORTAL_ROOT / "portal/editorial.mjs")],
        input=json.dumps({"source": source}),
        capture_output=True,
        text=True,
        cwd=settings.PORTAL_ROOT,
        timeout=20,
    )
    if result.returncode:
        raise ValueError("No se puede abrir en modo visual: " + result.stderr[-700:])
    return JsonResponse(json.loads(result.stdout))
