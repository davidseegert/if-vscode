#!/bin/bash
set -e

mkdir -p bin
go build -C ../if-lang -ldflags="-s -w" -o ../if-vscode/bin/if-lsp ./cmd/if-lsp

vsce package --allow-missing-repository
code --install-extension interactive-fiction-syntax-0.1.0.vsix || true
antigravity --install-extension interactive-fiction-syntax-0.1.0.vsix || true
