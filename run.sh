#!/usr/bin/env bash
# Build both applications or launch their compiled/development servers together.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

case "${1:-build}" in
  build)
    # Prepare the isolated Python environment and compile the panel before Astro.
    python3 scripts/admin/build_admin.py
    npm run build
    ;;
  start|dev)
    # Python supervises whole process groups so Ctrl+C leaves no orphan watchers.
    exec python3 scripts/admin/run_services.py "$1"
    ;;
  help|-h|--help)
    printf '%s\n' './run.sh build  Compila la web y el panel.' './run.sh start  Sirve ambos builds; compila primero si faltan.' './run.sh dev    Desarrollo de Astro + React/Django con guardado local automático.' 'Puertos opcionales: OEG_WEB_PORT=4321 OEG_ADMIN_PORT=8001'
    ;;
  *)
    printf 'Comando desconocido: %s. Usa build, start o dev.\n' "$1" >&2
    exit 2
    ;;
esac
