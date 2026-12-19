#!/usr/bin/env bash
set -euo pipefail

# Run per-command timing consistently for startup diagnostics.
timed() {
  /usr/bin/time -p "$@"
}

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
export PORT="${PORT:-${APP_PORT:-3000}}"

timed npm install --no-audit --no-fund

BUILD_DIR="$PROJECT_DIR/dist"
timed rm -rf "$BUILD_DIR"
timed mkdir -p "$BUILD_DIR"
timed cp -R index.html style.css game.js server.mjs package.json "$BUILD_DIR/"

DEPLOYMENT_DIR="${RUNNER_TEMP:-/home/runner/work/_temp}/omgithub-web"
timed mkdir -p "$DEPLOYMENT_DIR"
printf '%s' '{"project":"/home/runner/work/PlayGround/PlayGround","directory":"'"$BUILD_DIR"'"}' > "$DEPLOYMENT_DIR/deployment-output.json"

export STATIC_ROOT="$BUILD_DIR"
exec /usr/bin/time -p node server.mjs
