"""Environment-based configuration; runtime data and secrets never enter Git."""

import os
from pathlib import Path

PORTAL_ROOT = Path(__file__).resolve().parent
WORKSPACE = PORTAL_ROOT.parent
ROOT = Path(os.environ.get("OEG_WEBSITE_ROOT", WORKSPACE / "main_website")).resolve()
STATE = Path(os.environ.get("OEG_ADMIN_STATE", PORTAL_ROOT / ".data")).resolve()
STATE.mkdir(parents=True, exist_ok=True, mode=0o700)
DEBUG = os.environ.get("OEG_ADMIN_DEBUG", "0") == "1"
# Generate one durable secret locally; production must explicitly provide it.
secret_file = STATE / "secret.key"
if not secret_file.exists():
    import secrets

    try:
        fd = os.open(secret_file, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, "w") as stream:
            stream.write(secrets.token_urlsafe(64))
    except FileExistsError:
        pass
SECRET_KEY = os.environ.get("OEG_ADMIN_SECRET_KEY") or secret_file.read_text()
ALLOWED_HOSTS = os.environ.get("OEG_ADMIN_HOSTS", "127.0.0.1,localhost").split(",")
CSRF_TRUSTED_ORIGINS = [
    v for v in os.environ.get("OEG_ADMIN_ORIGINS", "").split(",") if v
]
INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.staticfiles",
    "admin_portal.portal.apps.PortalConfig",
]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
ROOT_URLCONF = "admin_portal.urls"
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [PORTAL_ROOT / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
            ]
        },
    }
]
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": STATE / "admin.sqlite3",
        "OPTIONS": {"timeout": 30, "transaction_mode": "IMMEDIATE"},
    }
}
AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"
    },
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]
LANGUAGE_CODE = "es"
TIME_ZONE = "Europe/Madrid"
USE_TZ = True
STATIC_URL = "/static/"
STATICFILES_DIRS = []
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
SESSION_COOKIE_NAME = "oeg_admin_session"
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Strict"
SESSION_COOKIE_AGE = 28800
SESSION_COOKIE_SECURE = os.environ.get("OEG_ADMIN_HTTPS", "0") == "1"
CSRF_COOKIE_SECURE = SESSION_COOKIE_SECURE
SECURE_SSL_REDIRECT = os.environ.get("OEG_ADMIN_HTTPS", "0") == "1"
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "SAMEORIGIN"
DATA_UPLOAD_MAX_MEMORY_SIZE = 12 * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 1024 * 1024
LOGIN_URL = "/login/"
# A dedicated content branch is pushed only after a user explicitly publishes.
CONTENT_BRANCH = os.environ.get("OEG_CONTENT_BRANCH", "codex/content")
GIT_REMOTE = os.environ.get("OEG_CONTENT_REMOTE", "")

# Trust forwarded HTTPS only when the server is explicitly placed behind a trusted proxy.
if os.environ.get("OEG_ADMIN_TRUST_PROXY"):
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

FRONTEND_DEV_URL = os.environ.get("OEG_FRONTEND_DEV_URL", "")
LOCAL_PREVIEW = os.environ.get("OEG_LOCAL_PREVIEW", "0") == "1"
LOCAL_PREVIEW_URL = os.environ.get("OEG_LOCAL_PREVIEW_URL", "http://127.0.0.1:4321")
