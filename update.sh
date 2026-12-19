#!/bin/bash
set -e

EXT_VER=$(sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' package.json | head -n 1)
LANG_VER=$(git -C ../if-lang describe --tags --dirty 2>/dev/null || true)
LDFLAGS="-s -w"
if [ -n "$LANG_VER" ]; then
    LDFLAGS="$LDFLAGS -X github.com/davidseegert/if-lang/pkg/version.Version=$LANG_VER"
fi

mkdir -p bin
go build -C ../if-lang -ldflags="$LDFLAGS" -o ../if-vscode/bin/if-lsp ./cmd/if-lsp

vsce package --allow-missing-repository
VSIX="interactive-fiction-syntax-${EXT_VER}.vsix"
code --install-extension "$VSIX" || true
antigravity --install-extension "$VSIX" || true
