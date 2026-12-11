#!/usr/bin/env bash
# Start both compiled applications through the shared launcher.
set -euo pipefail
exec "$(dirname "${BASH_SOURCE[0]}")/run.sh" start "$@"
