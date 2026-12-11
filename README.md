# Ontology Engineering Group — web and editorial portal

This repository contains the OEG public website, its content-management scripts, and the React editorial portal.

- `main_website/` — Astro website, content data, and Python content and publishing scripts.
- `admin_portal/` — React + TypeScript editorial interface and Django API.
- `run.sh` — build, start, or run both applications in development mode.

From the repository root:

```bash
./run.sh build
./start.sh
./dev.sh
```

In development mode, valid saved editorial changes are reflected in the local website preview without a push. Website and portal settings, dependencies, and documentation remain in their respective project folders.
