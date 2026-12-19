# Interactive Fiction (`.if`) VS Code Extension

Syntax highlighting and Language Server (`if-lsp`) support for Interactive Fiction (`.if`) projects in Visual Studio Code.

## Features

- **Syntax Highlighting**: TextMate grammar (`syntaxes/if.tmLanguage.json`) for `.if` comments, objects, commands, stack scripts, conditionals, loops, choices, variables, and `<# ... #>` media tags.
- **Language Server (`if-lsp`)**: Live diagnostics, hover docs, go-to-definition, and completions over stdio (auto-detects bundled `bin/if-lsp`, a workspace `if-lsp`/`if --lsp` binary, or `PATH`).
- **Command**: `Interactive Fiction: Restart Language Server` (`if.restartLanguageServer`).

## Configuration

| Setting | Default | Description |
| :--- | :--- | :--- |
| `if.languageServer.path` | `""` | Custom path to the `if-lsp` executable. Leave empty to use the bundled or workspace binary. |

## Build & Install Locally

Requires Go (to build `if-lsp` from `../if-lang`) and `@vscode/vsce`:

```bash
./update.sh
```

## License

Licensed under the [MIT License](LICENSE.md).

## Ecosystem

| Repository | Description |
| :--- | :--- |
| [**if-lang**](https://github.com/davidseegert/if-lang) | Core Interactive Fiction (`.if`) engine, compilers (C, JS, Z-code, Glulx, WASM), CLI/Web/MUD servers, linter, and LSP |
| [**if-demos**](https://github.com/davidseegert/if-demos) | Playable demo games built with IF (Kontor, Duskhollow, Batavia, Neon Rain, Rabenstein, Visual Novel, Shadow of Eldermere) |
| [**if-ai**](https://github.com/davidseegert/if-ai) | Optional zero-dependency AI intent-resolution sidecar for native `if-lang` hosts |
| [**if-vscode**](https://github.com/davidseegert/if-vscode) | VS Code extension with syntax highlighting and bundled `if-lsp` language server |
| [**if-zed**](https://github.com/davidseegert/if-zed) | Zed editor extension with tree-sitter grammar and syntax highlighting |
| [**if-skills**](https://github.com/davidseegert/if-skills) | Agent / LLM skills for authoring `.if` games and contributing to the engine |
| [**if-website**](https://github.com/davidseegert/if-website) | Documentation website ([if-lang.org](https://if-lang.org/)) |
