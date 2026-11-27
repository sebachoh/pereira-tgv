#!/usr/bin/env bash
# Arranca «Pereira en TGV M»: levanta el servidor local y abre el navegador.
cd "$(dirname "$0")" || exit 1
PUERTO="${1:-8765}"
( sleep 1; xdg-open "http://localhost:${PUERTO}/" >/dev/null 2>&1 || true ) &
exec python3 servidor.py "${PUERTO}"
