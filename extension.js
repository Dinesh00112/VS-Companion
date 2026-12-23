'use strict';
const vscode = require('vscode');
const crypto = require('crypto');

const SECTION = 'fidgetPet';
const KEYS = [
  'name', 'species', 'color', 'accessory', 'eyeStyle', 'personality', 'chattiness',
  'size', 'sound', 'reactToCoding', 'reducedMotion', 'breakReminderMinutes'
];

function getCfg() {
  const c = vscode.workspace.getConfiguration(SECTION);
  const out = {};
  for (const k of KEYS) out[k] = c.get(k);
  return out;
}

function activate(context) {
  /** Live webviews. When empty, every event handler below returns immediately => ~zero cost. */
  const webviews = new Set();
  const post = (msg) => { for (const w of webviews) w.postMessage(msg); };
  const event = (name, extra) => post({ type: 'event', name, ...extra });

  let cfg = getCfg();

  // ---------- webview plumbing ----------
  function html(webview) {
    const media = (f) => webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, 'media', f));
    const nonce = crypto.randomBytes(16).toString('base64');
    const csp = [
      "default-src 'none'",
      `style-src ${webview.cspSource}`,
      `script-src 'nonce-${nonce}'`,
      `img-src ${webview.cspSource} data:`
    ].join('; ');
    return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="${media('pet.css')}">
<title>Fidget Pet</title></head>
<body><div id="app"></div>
<script nonce="${nonce}" src="${media('pet.js')}"></script>
</body></html>`;
  }

  function wire(webview, disposables) {
    webview.options = { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')] };
    webview.html = html(webview);
    webviews.add(webview);
    disposables.push(
      webview.onDidReceiveMessage((m) => {
        if (!m || typeof m.type !== 'string') return;
        switch (m.type) {
          case 'ready':
            webview.postMessage({ type: 'init', config: cfg, stats: context.globalState.get('fidgetPet.stats') || null });
            break;
          case 'setConfig':
            if (KEYS.includes(m.key)) {
              vscode.workspace.getConfiguration(SECTION).update(m.key, m.value, vscode.ConfigurationTarget.Global);
            }
            break;
          case 'stats':
            if (m.stats && typeof m.stats === 'object') context.globalState.update('fidgetPet.stats', m.stats);
            break;
          case 'openSettings':
            vscode.commands.executeCommand('workbench.action.openSettings', 'fidgetPet');
            break;
        }
      })
    );
  }

  const viewProvider = {
    resolveWebviewView(view) {
      const disposables = [];
      wire(view.webview, disposables);
      view.onDidDispose(() => {
        webviews.delete(view.webview);
        disposables.forEach((d) => d.dispose());
      });
    }
  };
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('fidgetPet.view', viewProvider),
    vscode.window.registerWebviewViewProvider('fidgetPet.panel', viewProvider)
  );

  // ---------- commands ----------
  context.subscriptions.push(
    vscode.commands.registerCommand('fidgetPet.focus', () => vscode.commands.executeCommand('workbench.view.extension.fidgetPet')),
    vscode.commands.registerCommand('fidgetPet.openInEditor', () => {
      const panel = vscode.window.createWebviewPanel('fidgetPet.editor', `${cfg.name || 'Pet'} 🐾`,
        { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, {});
      const disposables = [];
      wire(panel.webview, disposables);
      panel.onDidDispose(() => {
        webviews.delete(panel.webview);
        disposables.forEach((d) => d.dispose());
      });
    }),
    vscode.commands.registerCommand('fidgetPet.poke', () => event('poke')),
    vscode.commands.registerCommand('fidgetPet.treat', () => event('snack')),
    vscode.commands.registerCommand('fidgetPet.randomize', () => event('randomize'))
  );

  // ---------- status bar ----------
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 0);
  status.command = 'fidgetPet.focus';
  status.tooltip = 'Show your Fidget Pet';
  const refreshStatus = () => { status.text = `$(heart) ${cfg.name || 'Pet'}`; };
  refreshStatus();
  status.show();
  context.subscriptions.push(status);

  // ---------- coding reactions (all handlers bail out instantly if nothing is visible) ----------
  const on = (reg) => context.subscriptions.push(reg);
  const live = () => webviews.size > 0 && cfg.reactToCoding;

  let typed = 0, lastTypeEvt = 0, lastActivity = 0;
  on(vscode.workspace.onDidChangeTextDocument((e) => {
    if (!live() || !e.contentChanges.length) return;
    const s = e.document.uri.scheme;
    if (s === 'output' || s === 'git' || s === 'vscode-userdata' || s === 'debug') return;
    typed++;
    const now = Date.now();
    if (typed >= 40 && now - lastTypeEvt > 25000) { typed = 0; lastTypeEvt = now; event('typing'); }
    else if (now - lastActivity > 5000) { lastActivity = now; event('activity'); }
  }));

  let lastSave = 0;
  on(vscode.workspace.onDidSaveTextDocument(() => {
    if (!live()) return;
    const now = Date.now();
    if (now - lastSave > 3000) { lastSave = now; event('save'); }
  }));

  // Errors: track per-file counts from changed URIs only (no full workspace scan).
  const errorsByUri = new Map();
  let errTotal = 0, diagTimer;
  on(vscode.languages.onDidChangeDiagnostics((e) => {
    if (!live()) return;
    clearTimeout(diagTimer);
    diagTimer = setTimeout(() => {
      for (const uri of e.uris) {
        const n = vscode.languages.getDiagnostics(uri).filter((d) => d.severity === vscode.DiagnosticSeverity.Error).length;
        if (n) errorsByUri.set(uri.toString(), n); else errorsByUri.delete(uri.toString());
      }
      let total = 0;
      for (const n of errorsByUri.values()) total += n;
      if (total > errTotal && errTotal === 0) event('errors', { count: total });
      else if (total === 0 && errTotal > 0) event('fixed');
      errTotal = total;
    }, 1500);
  }));

  on(vscode.tasks.onDidEndTaskProcess((e) => { if (live()) event(e.exitCode === 0 ? 'taskOk' : 'taskFail'); }));
  on(vscode.debug.onDidStartDebugSession(() => { if (live()) event('debugStart'); }));
  on(vscode.debug.onDidTerminateDebugSession(() => { if (live()) event('debugEnd'); }));
  if (typeof vscode.window.onDidEndTerminalShellExecution === 'function') {
    on(vscode.window.onDidEndTerminalShellExecution((e) => {
      if (live() && typeof e.exitCode === 'number' && e.exitCode !== 0) event('cmdFail');
    }));
  }

  let blurredAt = 0;
  on(vscode.window.onDidChangeWindowState((s) => {
    if (!s.focused) { blurredAt = Date.now(); return; }
    if (live() && blurredAt && Date.now() - blurredAt > 120000) event('focus');
    blurredAt = 0;
  }));

  // ---------- break reminders (one timer, fires rarely) ----------
  let breakTimer;
  const armBreak = () => {
    clearInterval(breakTimer);
    const mins = Number(cfg.breakReminderMinutes) || 0;
    if (mins > 0) breakTimer = setInterval(() => { if (webviews.size) event('break'); }, mins * 60000);
  };
  armBreak();
  context.subscriptions.push({ dispose: () => clearInterval(breakTimer) });

  // ---------- settings changes ----------
  on(vscode.workspace.onDidChangeConfiguration((e) => {
    if (!e.affectsConfiguration(SECTION)) return;
    cfg = getCfg();
    refreshStatus();
    armBreak();
    post({ type: 'config', config: cfg });
  }));
}

function deactivate() {}

module.exports = { activate, deactivate };
