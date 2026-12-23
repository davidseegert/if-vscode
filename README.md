# Interactive Fiction (`.if`, `.iftest`) VS Code Extension

Syntax highlighting for Interactive Fiction (`.if`) files and story tests (`.iftest`), plus Language Server (`if-lsp`) support for `.if` projects in Visual Studio Code.

## Features

- **Syntax Highlighting**: TextMate grammars for `.if` files (`syntaxes/if.tmLanguage.json` — comments, objects, commands, stack scripts, conditionals, loops, choices, variables, and `<# ... #>` media tags) and `.iftest` story tests (`syntaxes/iftest.tmLanguage.json` — adds `TEST`, `INPUT`, `OUTPUT`, and `EXPECT` directives on top of the `.if` grammar).
- **Language Server (`if-lsp`, `.if` files)**: Live diagnostics, hover docs, go-to-definition, and completions over stdio. Requires a separate `if-lang` installation (not bundled); detects a workspace `if-lsp`/`if` binary or `if-lsp`/`if --lsp` on `PATH`.
- **Command**: `Interactive Fiction: Restart Language Server` (`if.restartLanguageServer`).

## Requirements

Install `if-lang` separately and put the binary on your `PATH`:

- `if` (unified binary; the extension runs `if --lsp`), or
- `if-lsp` (standalone Language Server)

Download a release archive from [if-lang releases](https://github.com/davidseegert/if-lang/releases), or install with Go:

```bash
go install github.com/davidseegert/if-lang/cmd/if@latest
go install github.com/davidseegert/if-lang/cmd/if-lsp@latest
```

## Configuration

| Setting | Default | Description |
| :--- | :--- | :--- |
| `if.languageServer.path` | `""` | Custom path to `if-lsp`, or to the unified `if` binary (`--lsp` is passed automatically). Leave empty to use workspace binaries or `PATH` (`if-lsp`, then `if --lsp`). |

## Build & Install Locally

Requires Node/npm (`npx @vscode/vsce`). No Go toolchain is needed for the extension itself:

```bash
./update.sh
```

Or manually:

```bash
npx --yes @vscode/vsce package
code --install-extension interactive-fiction-syntax-0.1.1.vsix
```

## License

Licensed under the [MIT License](LICENSE.md).

## Ecosystem

| Repository | Description |
| :--- | :--- |
| [**if-lang**](https://github.com/davidseegert/if-lang) | Core Interactive Fiction (`.if`) engine, compilers (C, JS, Z-code, Glulx, WASM), CLI/Web/MUD servers, linter, and LSP |
| [**if-demos**](https://github.com/davidseegert/if-demos) | Playable demo games built with IF (Kontor, Duskhollow, Batavia, Neon Rain, Rabenstein, Visual Novel, Shadow of Eldermere) |
| [**if-ai**](https://github.com/davidseegert/if-ai) | Optional zero-dependency AI intent-resolution sidecar for native `if-lang` hosts |
| [**if-vscode**](https://github.com/davidseegert/if-vscode) | VS Code extension with syntax highlighting and LSP client (requires `if` or `if-lsp` on `PATH`) |
| [**if-zed**](https://github.com/davidseegert/if-zed) | Zed editor extension with tree-sitter grammar and syntax highlighting |
| [**if-skills**](https://github.com/davidseegert/if-skills) | Agent / LLM skills for authoring `.if` games and contributing to the engine |
| [**if-website**](https://github.com/davidseegert/if-website) | Documentation website ([if-lang.org](https://if-lang.org/)) |
