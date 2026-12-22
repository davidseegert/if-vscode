'use strict';

const vscode = require('vscode');
const cp = require('child_process');
const path = require('path');
const fs = require('fs');

function isExecutableFile(candidate) {
    try {
        if (!fs.statSync(candidate).isFile()) {
            return false;
        }
        fs.accessSync(candidate, fs.constants.X_OK);
        return true;
    } catch (_) {
        return false;
    }
}

function findOnPath(name) {
    const pathEnv = process.env.PATH || '';
    const dirs = pathEnv.split(path.delimiter).filter(Boolean);
    const exts = process.platform === 'win32'
        ? (process.env.PATHEXT || '.EXE;.CMD;.BAT;.COM').split(';').filter(Boolean)
        : [''];
    for (const dir of dirs) {
        for (const ext of exts) {
            const candidate = path.join(dir, name + ext);
            if (isExecutableFile(candidate)) {
                return candidate;
            }
        }
    }
    return null;
}

function commandForPath(binaryPath) {
    const base = path.basename(binaryPath).toLowerCase();
    const isUnified = base === 'if' || base === 'if.exe';
    return { command: binaryPath, args: isUnified ? ['--lsp'] : [] };
}

class LSPClient {
    constructor(context, outputChannel, diagnosticCollection) {
        this.context = context;
        this.output = outputChannel;
        this.diagnostics = diagnosticCollection;
        this.proc = null;
        this.nextId = 1;
        this.pending = new Map();
        this.buffer = Buffer.alloc(0);
    }

    resolveServerCommand() {
        const config = vscode.workspace.getConfiguration('if');
        const customPath = config.get('languageServer.path');
        if (customPath && customPath.trim() !== '') {
            const trimmed = customPath.trim();
            if (!isExecutableFile(trimmed)) {
                const message = `Configured "if.languageServer.path" is not executable: ${trimmed}`;
                this.output.appendLine(message);
                vscode.window.showWarningMessage(message);
                this._warnedMissing = true;
                return null;
            }
            return commandForPath(trimmed);
        }

        const folders = vscode.workspace.workspaceFolders;
        if (folders && folders.length > 0) {
            const root = folders[0].uri.fsPath;
            const binName = process.platform === 'win32' ? 'if-lsp.exe' : 'if-lsp';
            const ifName = process.platform === 'win32' ? 'if.exe' : 'if';
            const candidates = [
                path.join(root, 'if-lang', binName),
                path.join(root, 'if-lang', ifName),
                path.join(root, binName),
                path.join(root, ifName),
                path.join(root, 'if', binName),
                path.join(root, 'if', ifName)
            ];
            for (const candidate of candidates) {
                if (isExecutableFile(candidate)) {
                    return commandForPath(candidate);
                }
            }
        }

        const lspOnPath = findOnPath('if-lsp');
        if (lspOnPath) {
            return { command: lspOnPath, args: [] };
        }
        const ifOnPath = findOnPath('if');
        if (ifOnPath) {
            return { command: ifOnPath, args: ['--lsp'] };
        }
        return null;
    }

    async start() {
        this._warnedMissing = false;
        const resolved = this.resolveServerCommand();
        if (!resolved) {
            if (!this._warnedMissing) {
                const message = 'Interactive Fiction language server not found. Install if-lang (if or if-lsp) and make sure it is on PATH, or set "if.languageServer.path".';
                this.output.appendLine(message);
                vscode.window.showWarningMessage(message);
            }
            return false;
        }
        const { command, args } = resolved;
        this.output.appendLine(`Starting .if Language Server: ${command} ${args.join(' ')}`);

        try {
            this.proc = cp.spawn(command, args, {
                stdio: ['pipe', 'pipe', 'pipe']
            });
        } catch (err) {
            this.output.appendLine(`Failed to spawn language server: ${err.message}`);
            return false;
        }

        this.proc.on('error', (err) => {
            this.output.appendLine(`Language server error: ${err.message}`);
            for (const [, p] of this.pending) {
                p.reject(err);
            }
            this.pending.clear();
            this.proc = null;
        });

        this.proc.on('exit', (code) => {
            this.output.appendLine(`Language server exited with code ${code}`);
            for (const [, p] of this.pending) {
                p.reject(new Error('Language server exited'));
            }
            this.pending.clear();
            this.proc = null;
        });

        this.proc.stderr.on('data', (chunk) => {
            this.output.appendLine(chunk.toString('utf8'));
        });

        this.proc.stdout.on('data', (chunk) => {
            this.onData(chunk);
        });

        const folders = vscode.workspace.workspaceFolders;
        const rootUri = folders && folders.length > 0 ? folders[0].uri.toString() : '';
        const workspaceFolders = folders
            ? folders.map((f) => ({ uri: f.uri.toString(), name: f.name }))
            : [];

        let initResult;
        try {
            initResult = await this.sendRequest('initialize', {
                processId: process.pid,
                rootUri,
                workspaceFolders,
                capabilities: {}
            });
        } catch (err) {
            this.output.appendLine(`Language server initialization failed: ${err.message}`);
            return false;
        }

        this.checkVersionCompatibility(initResult);
        this.sendNotification('initialized', {});
        return true;
    }

    checkVersionCompatibility(initResult) {
        const srvVer = initResult && initResult.serverInfo && initResult.serverInfo.version;
        const extVer = this.context.extension && this.context.extension.packageJSON && this.context.extension.packageJSON.version;
        if (!srvVer || !extVer) {
            return;
        }
        const majorMinor = (v) => String(v).replace(/^v/, '').split(/[-+]/)[0].split('.').slice(0, 2).join('.');
        if (majorMinor(srvVer) !== majorMinor(extVer)) {
            const msg = `if-lsp (${srvVer}) and if-vscode (${extVer}) have different major.minor versions. Update them to the same ${majorMinor(srvVer)}.x series for full compatibility.`;
            this.output.appendLine(`Warning: ${msg}`);
            vscode.window.showWarningMessage(msg);
        }
    }

    onData(chunk) {
        this.buffer = Buffer.concat([this.buffer, chunk]);

        while (true) {
            const sepIdx = this.buffer.indexOf('\r\n\r\n');
            if (sepIdx === -1) {
                return;
            }

            const headerStr = this.buffer.slice(0, sepIdx).toString('ascii');
            const match = /Content-Length:\s*(\d+)/i.exec(headerStr);
            if (!match) {
                this.buffer = this.buffer.slice(sepIdx + 4);
                continue;
            }

            const contentLength = parseInt(match[1], 10);
            const totalLength = sepIdx + 4 + contentLength;
            if (this.buffer.length < totalLength) {
                return;
            }

            const bodyBuf = this.buffer.slice(sepIdx + 4, totalLength);
            this.buffer = this.buffer.slice(totalLength);

            try {
                const msg = JSON.parse(bodyBuf.toString('utf8'));
                this.handleMessage(msg);
            } catch (err) {
                this.output.appendLine(`Failed to parse LSP JSON: ${err.message}`);
            }
        }
    }

    handleMessage(msg) {
        if (msg.id !== undefined && msg.method === undefined) {
            const pending = this.pending.get(msg.id);
            if (pending) {
                this.pending.delete(msg.id);
                if (msg.error) {
                    pending.reject(new Error(msg.error.message || 'LSP error'));
                } else {
                    pending.resolve(msg.result);
                }
            }
            return;
        }

        if (msg.method === 'textDocument/publishDiagnostics' && msg.params) {
            const uri = vscode.Uri.parse(msg.params.uri);
            const diags = (msg.params.diagnostics || []).map((d) => {
                const range = new vscode.Range(
                    new vscode.Position(d.range.start.line, d.range.start.character),
                    new vscode.Position(d.range.end.line, d.range.end.character)
                );
                let severity = vscode.DiagnosticSeverity.Error;
                if (d.severity === 2) severity = vscode.DiagnosticSeverity.Warning;
                else if (d.severity === 3) severity = vscode.DiagnosticSeverity.Information;
                else if (d.severity === 4) severity = vscode.DiagnosticSeverity.Hint;

                const diag = new vscode.Diagnostic(range, d.message, severity);
                diag.source = d.source || 'if-lsp';
                diag.code = d.code;
                return diag;
            });
            this.diagnostics.set(uri, diags);
        }
    }

    sendRaw(obj) {
        if (!this.proc || !this.proc.stdin.writable) {
            return;
        }
        const json = JSON.stringify(obj);
        const byteLen = Buffer.byteLength(json, 'utf8');
        this.proc.stdin.write(`Content-Length: ${byteLen}\r\n\r\n${json}`, 'utf8');
    }

    sendNotification(method, params) {
        this.sendRaw({
            jsonrpc: '2.0',
            method,
            params
        });
    }

    sendRequest(method, params) {
        if (!this.proc) {
            return Promise.resolve(null);
        }
        const id = this.nextId++;
        return new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject });
            this.sendRaw({
                jsonrpc: '2.0',
                id,
                method,
                params
            });
        });
    }

    async stop() {
        if (!this.proc) {
            return;
        }
        try {
            await this.sendRequest('shutdown', null);
            this.sendNotification('exit', null);
        } catch (_) {
            // Ignore shutdown errors
        }
        if (this.proc) {
            this.proc.kill();
            this.proc = null;
        }
    }
}

function mapCompletionKind(lspKind) {
    switch (lspKind) {
        case 3: return vscode.CompletionItemKind.Function;
        case 6: return vscode.CompletionItemKind.Variable;
        case 7: return vscode.CompletionItemKind.Class;
        case 14: return vscode.CompletionItemKind.Keyword;
        case 17: return vscode.CompletionItemKind.File;
        case 21: return vscode.CompletionItemKind.Constant;
        default: return vscode.CompletionItemKind.Text;
    }
}

function mapSymbolKind(lspKind) {
    switch (lspKind) {
        case 5: return vscode.SymbolKind.Class;
        case 12: return vscode.SymbolKind.Function;
        case 13: return vscode.SymbolKind.Variable;
        case 24: return vscode.SymbolKind.Event;
        default: return vscode.SymbolKind.Object;
    }
}

function toVSCodeDocumentSymbol(sym) {
    const range = new vscode.Range(
        new vscode.Position(sym.range.start.line, sym.range.start.character),
        new vscode.Position(sym.range.end.line, sym.range.end.character)
    );
    const selRange = new vscode.Range(
        new vscode.Position(sym.selectionRange.start.line, sym.selectionRange.start.character),
        new vscode.Position(sym.selectionRange.end.line, sym.selectionRange.end.character)
    );
    const item = new vscode.DocumentSymbol(
        sym.name,
        sym.detail || '',
        mapSymbolKind(sym.kind),
        range,
        selRange
    );
    if (Array.isArray(sym.children)) {
        item.children = sym.children.map(toVSCodeDocumentSymbol);
    }
    return item;
}

let client = null;

async function activate(context) {
    const outputChannel = vscode.window.createOutputChannel('Interactive Fiction LSP');
    const diagnosticCollection = vscode.languages.createDiagnosticCollection('if');
    context.subscriptions.push(outputChannel, diagnosticCollection);

    client = new LSPClient(context, outputChannel, diagnosticCollection);
    await client.start();

    const syncOpenDoc = (doc) => {
        if (doc.languageId !== 'if') return;
        client.sendNotification('textDocument/didOpen', {
            textDocument: {
                uri: doc.uri.toString(),
                languageId: doc.languageId,
                version: doc.version,
                text: doc.getText()
            }
        });
    };

    vscode.workspace.textDocuments.forEach(syncOpenDoc);

    context.subscriptions.push(
        vscode.workspace.onDidOpenTextDocument(syncOpenDoc),
        vscode.workspace.onDidChangeTextDocument((e) => {
            if (e.document.languageId !== 'if') return;
            client.sendNotification('textDocument/didChange', {
                textDocument: {
                    uri: e.document.uri.toString(),
                    version: e.document.version
                },
                contentChanges: [{ text: e.document.getText() }]
            });
        }),
        vscode.workspace.onDidSaveTextDocument((doc) => {
            if (doc.languageId !== 'if') return;
            client.sendNotification('textDocument/didSave', {
                textDocument: { uri: doc.uri.toString() },
                text: doc.getText()
            });
        }),
        vscode.workspace.onDidCloseTextDocument((doc) => {
            if (doc.languageId !== 'if') return;
            diagnosticCollection.delete(doc.uri);
            client.sendNotification('textDocument/didClose', {
                textDocument: { uri: doc.uri.toString() }
            });
        }),
        vscode.commands.registerCommand('if.restartLanguageServer', async () => {
            await client.stop();
            diagnosticCollection.clear();
            const started = await client.start();
            if (started) {
                vscode.workspace.textDocuments.forEach(syncOpenDoc);
                vscode.window.showInformationMessage('Interactive Fiction Language Server restarted.');
            }
        }),
        vscode.languages.registerCompletionItemProvider(
            'if',
            {
                async provideCompletionItems(document, position) {
                    const res = await client.sendRequest('textDocument/completion', {
                        textDocument: { uri: document.uri.toString() },
                        position: { line: position.line, character: position.character }
                    });
                    if (!Array.isArray(res)) return [];
                    return res.map((it) => {
                        const item = new vscode.CompletionItem(it.label, mapCompletionKind(it.kind));
                        if (it.detail) item.detail = it.detail;
                        if (it.insertText) item.insertText = it.insertText;
                        if (it.documentation && it.documentation.value) {
                            item.documentation = new vscode.MarkdownString(it.documentation.value);
                        }
                        return item;
                    });
                }
            },
            '#', '@', '$', '&', ':', ';', ' '
        ),
        vscode.languages.registerHoverProvider('if', {
            async provideHover(document, position) {
                const res = await client.sendRequest('textDocument/hover', {
                    textDocument: { uri: document.uri.toString() },
                    position: { line: position.line, character: position.character }
                });
                if (!res || !res.contents || !res.contents.value) return null;
                const md = new vscode.MarkdownString(res.contents.value);
                if (res.range) {
                    const range = new vscode.Range(
                        new vscode.Position(res.range.start.line, res.range.start.character),
                        new vscode.Position(res.range.end.line, res.range.end.character)
                    );
                    return new vscode.Hover(md, range);
                }
                return new vscode.Hover(md);
            }
        }),
        vscode.languages.registerDefinitionProvider('if', {
            async provideDefinition(document, position) {
                const res = await client.sendRequest('textDocument/definition', {
                    textDocument: { uri: document.uri.toString() },
                    position: { line: position.line, character: position.character }
                });
                if (!Array.isArray(res)) return null;
                return res.map((loc) => new vscode.Location(
                    vscode.Uri.parse(loc.uri),
                    new vscode.Range(
                        new vscode.Position(loc.range.start.line, loc.range.start.character),
                        new vscode.Position(loc.range.end.line, loc.range.end.character)
                    )
                ));
            }
        }),
        vscode.languages.registerDocumentSymbolProvider('if', {
            async provideDocumentSymbols(document) {
                const res = await client.sendRequest('textDocument/documentSymbol', {
                    textDocument: { uri: document.uri.toString() }
                });
                if (!Array.isArray(res)) return [];
                return res.map(toVSCodeDocumentSymbol);
            }
        })
    );
}

async function deactivate() {
    if (client) {
        await client.stop();
        client = null;
    }
}

module.exports = { activate, deactivate };

