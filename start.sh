#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$PROJECT_DIR/app"
BUILD_DIR="$APP_DIR/dist"
PORT="${PORT:-3000}"
DEPLOYMENT_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
DEPLOYMENT_FILE="$DEPLOYMENT_DIR/deployment-output.json"

if [[ ! "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
  echo "PORT must be an integer from 1 to 65535." >&2
  exit 1
fi
if [[ ! -f "$APP_DIR/package.json" || ! -f "$APP_DIR/package-lock.json" ]]; then
  echo "Expected app/package.json and app/package-lock.json under $PROJECT_DIR." >&2
  exit 1
fi

/usr/bin/time -p mkdir -p "$DEPLOYMENT_DIR"
cd "$APP_DIR"
/usr/bin/time -p pwd
/usr/bin/time -p npm ci
/usr/bin/time -p npm run build

/usr/bin/time -p node - "$PROJECT_DIR" "$BUILD_DIR" "$DEPLOYMENT_FILE" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const [project, directory, output] = process.argv.slice(2);
const resolvedProject = path.resolve(project);
const resolvedDirectory = path.resolve(directory);
if (!resolvedDirectory.startsWith(resolvedProject + path.sep)) {
  throw new Error('Built static directory must be inside the project directory.');
}
if (!fs.existsSync(path.join(resolvedDirectory, 'index.html'))) {
  throw new Error(`Built static directory has no index.html: ${resolvedDirectory}`);
}
fs.writeFileSync(output, JSON.stringify({ project: resolvedProject, directory: resolvedDirectory }) + '\n');
NODE

export PORT
exec /usr/bin/time -p npm run preview -- --host 0.0.0.0 --port "$PORT" --strictPort
