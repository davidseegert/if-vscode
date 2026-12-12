# Interactive Fiction (`.if`) VS Code Extension

Syntax highlighting and a zero-dependency **Language Server (`if-lsp`)** for Interactive Fiction (`.if`) projects.

## Features

- **Live Diagnostics**: Detects missing `#rooms`, unknown `@objects` or `< parent` templates, unknown Forth words, right-to-left stack underflows, read-only `$_` variable mutations, and dangling `~` else blocks.
- **Autocomplete**: Suggests `#rooms`, `@objects`, `$variables`, system variables (`$_*`), built-in Forth words, and custom `words/*.if`.
- **Hover Documentation**: Displays Forth word signatures, stack effects, **right-to-left execution order** for the active line, and room/object previews.
- **Go to Definition (`F12` / `Cmd+Click`)**: Jumps to `#room` files, `@object` definitions, custom `words/`, and `$variable` declarations.
- **Document Outline**: Lists `@` objects, `!` commands, `>` choices, and `$` variables.
- **Commands**: `Interactive Fiction: Restart Language Server` (`if.restartLanguageServer`).

## Configuration

Set `if.languageServer.path` in VS Code settings to override the `if-lsp` binary path. When left empty, the extension searches in order:

1. Bundled `bin/if-lsp` (`bin/if-lsp.exe` on Windows)
2. Workspace `if-lang/if-lsp` or `if-lsp` (and legacy `if/if-lsp`)
3. Workspace `if-lang/if --lsp` or `if --lsp`
4. `if-lsp` on `PATH`

## Build & Install

Requires **Go** (with sibling `../if-lang` repository) and **`@vscode/vsce`**:

```bash
./update.sh
```

This builds `if-lsp` from `../if-lang` into `bin/if-lsp`, packages the `.vsix`, and installs it into VS Code / Antigravity.

## Related Repositories

- **Engine & Compiler (`if-lang`)**: <https://github.com/davidseegert/if-lang>
- **Website & Docs (`if-website`)**: <https://github.com/davidseegert/if-website>
- **Zed Extension (`if-zed`)**: <https://github.com/davidseegert/if-zed>
- **Agent Skills (`if-skill`)**: <https://github.com/davidseegert/if-skills>
