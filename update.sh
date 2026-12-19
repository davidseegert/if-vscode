#!/bin/bash
set -e

EXT_VER=$(sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' package.json | head -n 1)

npx --yes @vscode/vsce package

VSIX="interactive-fiction-syntax-${EXT_VER}.vsix"
for cli in code antigravity; do
    if command -v "$cli" >/dev/null 2>&1; then
        "$cli" --install-extension "$VSIX" || true
    fi
done
