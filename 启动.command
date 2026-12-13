#!/bin/zsh
cd "$(dirname "$0")" || exit 1
if command -v node >/dev/null; then
  node tools/server.cjs 4173 --open
else
  open index.html
fi
