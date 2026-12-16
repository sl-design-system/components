'use strict';

const path = require('node:path'),
  vscode = require('vscode'),
  { checkCss, createTheme } = require('./checker.js'),
  { tokenCompletionContext, tokenCompletions } = require('./completion.js');

function activate(context) {
  const decoration = vscode.window.createTextEditorDecorationType({
      textDecoration: 'underline wavy #a855f7'
    }),
    status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right),
    output = vscode.window.createOutputChannel('SL Theme Tokens'),
    themes = new Map(),
    watchers = new Map();
  let timer,
    revision = 0;

  context.subscriptions.push(decoration, status, output, {
    dispose() {
      clearTimeout(timer);
      for (const watcher of watchers.values()) watcher.dispose();
    }
  });

  function settings(uri) {
    return vscode.workspace.getConfiguration('slThemeTokens', uri);
  }

  function themeUri(uri) {
    const config = settings(uri),
      configured = config.get('themePath'),
      folder = vscode.workspace.getWorkspaceFolder(uri);

    if (!configured) throw new Error('Configure slThemeTokens.themePath.');
    if (!path.isAbsolute(configured) && !folder) {
      throw new Error('A relative theme path requires a workspace folder.');
    }
    return vscode.Uri.file(
      path.isAbsolute(configured) ? configured : path.resolve(folder.uri.fsPath, configured)
    );
  }

  function invalidate() {
    themes.clear();
    schedule();
  }

  async function getTheme(uri) {
    const target = themeUri(uri),
      key = target.toString();
    if (!watchers.has(key)) {
      const watcher = vscode.workspace.createFileSystemWatcher(
        new vscode.RelativePattern(
          vscode.Uri.file(path.dirname(target.fsPath)),
          path.basename(target.fsPath)
        )
      );
      watcher.onDidChange(invalidate);
      watcher.onDidCreate(invalidate);
      watcher.onDidDelete(invalidate);
      watchers.set(key, watcher);
    }
    if (!themes.has(key)) {
      const loading = vscode.workspace.openTextDocument(target).then(document => {
        return createTheme(document.getText(), target.fsPath);
      });
      themes.set(key, loading);
      loading.catch(() => {
        if (themes.get(key) === loading) themes.delete(key);
      });
    }
    return themes.get(key);
  }

  async function check(document) {
    const theme = await getTheme(document.uri);
    return checkCss(
      document.getText(),
      theme,
      settings(document.uri).get('tokenPrefix'),
      document.uri.fsPath
    );
  }

  function describe(issue) {
    return issue.reason === 'undefined'
      ? `${issue.token} is not defined in the configured theme.`
      : `${issue.token} cannot be resolved in the configured theme.`;
  }

  async function refresh() {
    const current = ++revision,
      editors = vscode.window.visibleTextEditors.filter(
        editor => editor.document.languageId === 'css'
      );
    let failure;
    await Promise.all(
      editors.map(async editor => {
        try {
          const issues = await check(editor.document);
          if (current !== revision) return;
          editor.setDecorations(
            decoration,
            issues.map(issue => ({
              range: new vscode.Range(
                editor.document.positionAt(issue.start),
                editor.document.positionAt(issue.end)
              ),
              hoverMessage: describe(issue)
            }))
          );
        } catch (error) {
          if (current !== revision) return;
          editor.setDecorations(decoration, []);
          failure = error;
        }
      })
    );
    if (current !== revision) return;
    if (failure) {
      status.text = '$(warning) SL tokens: check failed';
      status.tooltip = String(failure);
      status.command = 'slThemeTokens.showOutput';
      output.appendLine(String(failure));
      status.show();
    } else {
      status.hide();
    }
  }

  function schedule() {
    revision++;
    clearTimeout(timer);
    timer = setTimeout(() => void refresh(), 250);
  }

  async function report() {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders?.length) {
      void vscode.window.showErrorMessage('Open a workspace folder to create a token report.');
      return;
    }

    try {
      const result = await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: 'Checking CSS theme tokens',
          cancellable: true
        },
        async (progress, cancellation) => {
          const lines = ['# SL theme token report', ''],
            failures = [];
          let count = 0;

          for (const folder of folders) {
            if (cancellation.isCancellationRequested) return;
            const config = settings(folder.uri),
              target = themeUri(folder.uri),
              theme = await getTheme(folder.uri),
              files = await vscode.workspace.findFiles(
                new vscode.RelativePattern(folder, '**/*.css'),
                config.get('reportExclude'),
                undefined,
                cancellation
              );
            lines.push(`## ${folder.name}`, '', `Theme: \`${target.fsPath}\``, '');
            files.sort((a, b) => a.fsPath.localeCompare(b.fsPath));
            for (const uri of files) {
              if (cancellation.isCancellationRequested) return;
              progress.report({ message: vscode.workspace.asRelativePath(uri) });
              try {
                const document = await vscode.workspace.openTextDocument(uri),
                  issues = checkCss(
                    document.getText(),
                    theme,
                    settings(uri).get('tokenPrefix'),
                    uri.fsPath
                  );
                for (const issue of issues) {
                  const position = document.positionAt(issue.start),
                    file = vscode.workspace.asRelativePath(uri);
                  lines.push(
                    `- \`${file}:${position.line + 1}:${position.character + 1}\` — ${describe(issue)}`
                  );
                  count++;
                }
              } catch (error) {
                failures.push(`${vscode.workspace.asRelativePath(uri)}: ${String(error)}`);
              }
            }
            lines.push('');
          }
          lines.splice(2, 0, `Found ${count} unresolved token reference(s).`, '');
          if (failures.length) {
            lines.push('## Files not checked', '', ...failures.map(failure => `- ${failure}`), '');
          }
          return lines.join('\n');
        }
      );
      if (result === undefined) return;
      const document = await vscode.workspace.openTextDocument({
        language: 'markdown',
        content: result
      });
      await vscode.window.showTextDocument(document);
    } catch (error) {
      output.appendLine(String(error));
      void vscode.window.showErrorMessage(`SL Theme Tokens: ${String(error)}`);
    }
  }

  context.subscriptions.push(
    vscode.languages.registerCompletionItemProvider(
      { language: 'css' },
      {
        async provideCompletionItems(document, position) {
          try {
            const completion = tokenCompletionContext(
              document.getText(),
              document.offsetAt(position)
            );
            if (!completion) return;
            const theme = await getTheme(document.uri),
              tokens = tokenCompletions(
                completion.query,
                theme,
                settings(document.uri).get('tokenPrefix')
              ),
              range = new vscode.Range(
                document.positionAt(completion.start),
                document.positionAt(completion.end)
              );
            return new vscode.CompletionList(
              tokens.map(token => {
                const item = new vscode.CompletionItem(token, vscode.CompletionItemKind.Variable);
                item.range = range;
                item.filterText = completion.query;
                return item;
              }),
              true
            );
          } catch (error) {
            status.text = '$(warning) SL tokens: completion failed';
            status.tooltip = String(error);
            status.command = 'slThemeTokens.showOutput';
            output.appendLine(String(error));
            status.show();
          }
        }
      },
      '(',
      '-'
    ),
    vscode.commands.registerCommand('slThemeTokens.createReport', report),
    vscode.commands.registerCommand('slThemeTokens.showOutput', () => output.show()),
    vscode.window.onDidChangeVisibleTextEditors(schedule),
    vscode.workspace.onDidChangeConfiguration(event => {
      if (event.affectsConfiguration('slThemeTokens')) invalidate();
    }),
    vscode.workspace.onDidChangeTextDocument(event => {
      if (themes.has(event.document.uri.toString())) invalidate();
      else if (event.document.languageId === 'css') schedule();
    })
  );
  schedule();
}

module.exports = { activate };
