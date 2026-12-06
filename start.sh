#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ ! -f frontend/dist/index.html ]]; then
  (cd frontend && npm ci && npm run build)
fi
if [[ ! -x .venv/bin/python ]]; then
  python3 -m venv .venv
fi
if ! .venv/bin/python -c 'import fastapi, uvicorn, multipart, pypdf, docx' 2>/dev/null; then
  .venv/bin/python -m pip install -r backend/requirements.txt
fi
exec .venv/bin/python -m uvicorn main:app --app-dir backend --host "${RESUMIND_HOST:-127.0.0.1}" --port "${PORT:-8000}"
