#!/usr/bin/env bash
# Run the website and dashboard in development mode with reload/watchers.
set -euo pipefail
exec "$(dirname "${BASH_SOURCE[0]}")/run.sh" dev "$@"
