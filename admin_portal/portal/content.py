"""Schema-driven access to all existing content; files remain the source of truth."""

import hashlib
import json
from pathlib import Path
import re
from django.conf import settings
from jsonschema import Draft202012Validator, FormatChecker
from referencing import Registry, Resource
from .models import Draft

COLLECTIONS = {
    "people": ("Personas", "people/active", "person"),
    "blog": ("Artículos", "blog", "blog-post"),
    "projects": ("Proyectos", "projects", "project"),
    "publications": ("Publicaciones", "publications", "publication"),
    "research": ("Investigación", "research", "research"),
    "resources": ("Recursos abiertos", "resources", "resource"),
    "opportunities": ("Convocatorias", "opportunities/active", "opportunity"),
    "organizations": ("Organizaciones", "organizations", "organization"),
    "awards": ("Premios", "awards", "award"),
    "pages": ("Páginas", "pages", "page"),
    "people-archive": ("Personas archivadas", "people/archive", "archived-person"),
    "opportunities-archive": (
        "Convocatorias archivadas",
        "opportunities/archive",
        "opportunity",
    ),
    "config": ("Configuración", "config", None),
    "translations": ("Traducciones", "translations", None),
}


def repository():
    """Read the managed content checkout once initialized, otherwise the website."""
    checkout = settings.STATE / "repository"
    return checkout if (checkout / ".git").exists() else settings.ROOT


def safe_path(value):
    """Accept only known JSON record layouts, excluding traversal and arbitrary files."""
    if not isinstance(value, str) or not re.fullmatch(
        r"content/[a-zA-Z0-9_./-]+\.json", value
    ):
        raise ValueError("Ruta de contenido inválida.")
    if str(Path(value)) != value:
        raise ValueError("Ruta de contenido no canónica.")
    parts = Path(value).parts
    if ".." in parts or "." in parts:
        raise ValueError("Ruta de contenido inválida.")
    for key, (_, folder, _) in COLLECTIONS.items():
        parent = Path("content") / folder
        if (
            key == "blog"
            and Path(value).parent.parent == parent
            and Path(value).name == "metadata.json"
        ) or (key != "blog" and Path(value).parent == parent):
            return key, Path(value)
    raise ValueError("Colección desconocida.")


def schema_for(path):
    """Resolve existing schemas locally; translations are bilingual string dictionaries."""
    key, relative = safe_path(path)
    name = COLLECTIONS[key][2]
    if key == "translations":
        return {"type": "object", "additionalProperties": {"type": "string"}}
    if key == "config":
        name = "config/" + relative.stem
    schema = settings.ROOT / "schemas" / (name + ".schema.json")
    if not schema.is_file():
        raise ValueError("No existe un esquema para este archivo.")
    return json.loads(schema.read_text())


def resolve_schema(schema):
    """Expand the common localized fields for rendering approachable form controls."""
    if isinstance(schema, dict) and "$ref" in schema:
        ref = schema["$ref"]
        if ref.startswith("common.schema.json#/$defs/"):
            common = json.loads(
                (settings.ROOT / "schemas/common.schema.json").read_text()
            )
            return resolve_schema(common["$defs"][ref.rsplit("/", 1)[1]])
    if isinstance(schema, dict):
        return {key: resolve_schema(value) for key, value in schema.items()}
    if isinstance(schema, list):
        return [resolve_schema(value) for value in schema]
    return schema


def fingerprint(path, base=None):
    """Hash metadata plus article bodies to detect concurrent external imports."""
    _, relative = safe_path(path)
    root = base or repository()
    files = [relative]
    if relative.name == "metadata.json":
        files += [relative.parent / (lang + ".mdx") for lang in ("en", "es")]
    digest = hashlib.sha256()
    for file in files:
        actual = root / file
        digest.update(str(file).encode())
        digest.update(actual.read_bytes() if actual.exists() else b"__missing__")
    return digest.hexdigest()


def read_record(path):
    """Return staged content when present, preserving any imported metadata fields."""
    safe_path(path)
    draft = Draft.objects.filter(path=path).first()
    if draft:
        return {
            "path": path,
            "document": draft.document,
            "bodies": draft.bodies,
            "version": draft.version,
            "base_hash": draft.base_hash,
            "deleted": draft.deleted,
        }
    file = repository() / path
    if not file.is_file():
        raise ValueError("Contenido no encontrado.")
    bodies = {}
    if file.name == "metadata.json":
        if any(not (file.parent / (lang + ".mdx")).is_file() for lang in ("en", "es")):
            raise ValueError(
                "Artículo incompleto: faltan los archivos MDX en inglés o español."
            )
        bodies = {
            lang: (file.parent / (lang + ".mdx")).read_text() for lang in ("en", "es")
        }
    return {
        "path": path,
        "document": json.loads(file.read_text()),
        "bodies": bodies,
        "version": 0,
        "base_hash": fingerprint(path),
        "deleted": False,
    }


def catalog():
    """List every collection, including generated draft posts and archived entities."""
    records = {}
    root = repository()
    for key, (_, folder, _) in COLLECTIONS.items():
        pattern = "*/metadata.json" if key == "blog" else "*.json"
        for file in (root / "content" / folder).glob(pattern):
            records[str(file.relative_to(root))] = (
                key,
                json.loads(file.read_text()),
                False,
                False,
            )
    for draft in Draft.objects.all():
        key, _ = safe_path(draft.path)
        records[draft.path] = (key, draft.document, True, draft.deleted)
    rows = []
    for path, (key, data, changed, deleted) in records.items():
        title = data.get("title", {}) if isinstance(data, dict) else {}
        title = title.get("es") or title.get("en") if isinstance(title, dict) else title
        rows.append(
            {
                "path": path,
                "collection": key,
                "title": title or Path(path).stem,
                "id": data.get("id", Path(path).stem)
                if isinstance(data, dict)
                else Path(path).stem,
                "slug": data.get("slug") if isinstance(data, dict) else None,
                "status": data.get("status") if isinstance(data, dict) else None,
                "photo": data.get("photo") if isinstance(data, dict) else None,
                "changed": changed,
                "deleted": deleted,
            }
        )
    return rows


def validate_record(path, document, bodies):
    """Validate schemas, immutable identity and bilingual bodies before staging a draft."""
    key, relative = safe_path(path)
    common = json.loads((settings.ROOT / "schemas/common.schema.json").read_text())
    registry = Registry().with_resource(common["$id"], Resource.from_contents(common))
    schema = schema_for(path)
    # Config schemas have relative refs but no $id; assign a local resolver base.
    schema = {
        "$id": "https://oeg.fi.upm.es/schemas/"
        + (COLLECTIONS[key][2] or "config/" + relative.stem)
        + ".schema.json",
        **schema,
    }
    errors = sorted(
        Draft202012Validator(
            schema, registry=registry, format_checker=FormatChecker()
        ).iter_errors(document),
        key=lambda error: str(error.path),
    )
    if errors:
        raise ValueError(
            "; ".join(
                f"{'.'.join(map(str, e.path)) or 'registro'}: {e.message}"
                for e in errors[:8]
            )
        )
    if isinstance(document, dict) and key not in ("config", "translations"):
        ident = document.get("id", "")
        if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9-]*", ident):
            raise ValueError("El ID debe contener letras, números y guiones.")
        expected = document.get("slug") if key == "blog" else ident
        if (relative.parent.name if key == "blog" else relative.stem) != expected:
            raise ValueError("El ID/slug debe coincidir con la ruta del registro.")
        file = repository() / relative
        if file.exists():
            old = json.loads(file.read_text())
            if any(document.get(field) != old.get(field) for field in ("id", "slug")):
                raise ValueError(
                    "El ID y el slug de contenido existente no se pueden cambiar."
                )
        for row in catalog():
            if row["path"] != path and not row["deleted"] and key != "pages":
                if (
                    row["collection"] not in ("config", "translations", "pages")
                    and row["id"] == ident
                ):
                    raise ValueError("Este ID ya existe en otra colección.")
                if row["collection"] == key and row.get("slug") == document.get("slug"):
                    raise ValueError("El slug ya está en uso.")

    # Schemas validate URI shape; editorial links additionally require safe protocols.
    def check_links(value, field=""):
        """Reject executable URLs while preserving ordinary relative public image paths."""
        if isinstance(value, dict):
            for name, child in value.items():
                if name in ("__proto__", "constructor", "prototype"):
                    raise ValueError("Nombre de propiedad no permitido.")
                check_links(child, name)
        elif isinstance(value, list):
            for child in value:
                check_links(child, field)
        elif isinstance(value, str) and value:
            if re.match(r"^\s*(javascript|data|vbscript):", value, re.I):
                raise ValueError(f"Protocolo no permitido en {field}.")
            if field == "photo" and (
                not value.startswith("/") or ".." in Path(value).parts
            ):
                raise ValueError(
                    "La imagen debe ser una ruta de la biblioteca multimedia."
                )

    check_links(document)
    if key == "blog":
        if set(bodies) != {"en", "es"} or any(
            not isinstance(value, str) or not value.strip() for value in bodies.values()
        ):
            raise ValueError("Añade el artículo en español e inglés.")
        if document["status"] == "published" and not document.get("publishedAt"):
            raise ValueError("Selecciona una fecha de publicación.")
