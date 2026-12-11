"""Private dashboard routes, separate from the public Astro website."""

from django.urls import path
from django.contrib.staticfiles.views import serve
from admin_portal.portal import views

urlpatterns = [
    path("", views.dashboard),
    path("login/", views.login_page),
    path("logout/", views.logout_view),
    path("api/bootstrap", views.bootstrap),
    path("api/record", views.record),
    path("api/new", views.new_record),
    path("api/media", views.media),
    path("api/media/file", views.media_file),
    path("api/jobs", views.jobs),
    path("api/move", views.move_record),
    path("api/users", views.users),
    path("api/roles", views.roles),
    path("preview/<uuid:job_id>/", views.preview_file),
    path("preview/<uuid:job_id>/<path:path>", views.preview_file),
    path("static/<path:path>", serve, {"insecure": True}),
]
