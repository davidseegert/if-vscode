# Interactive Fiction (`.if`) VS Code Extension

Provides syntax highlighting and a zero-dependency **Language Server (`if-lsp`)** for `.if` interactive fiction files.

## Features
* **Live Diagnostics**: Catches missing `#rooms`, unknown `@objects` or `< Parent` templates, unknown Forth words, right-to-left stack underflows, read-only `$_` variable mutations, and dangling `~` else blocks.
* **Autocomplete**: Suggests `#rooms`, `@objects`, `$variables`, system variables (`$_*`), built-in Forth words, and custom `words/`.
* **Hover Documentation**: Shows Forth word signatures, stack effects, **right-to-left execution order** for the current line, and room/object previews.
* **Go to Definition (`F12` / `Cmd+Click`)**: Jump directly to `#room` files, `@object` definitions, custom `words/`, and `$variable` declarations.
* **Document Outline**: Navigate `@` objects, `!` commands, `>` choices, and `$` variables.

## Build & Install

```bash
./update.sh
```
