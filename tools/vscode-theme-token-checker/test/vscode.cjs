'use strict';

const assert = require('node:assert/strict'),
  vscode = require('vscode');

async function run() {
  const extension = vscode.extensions.getExtension('sl-design-system.sl-theme-token-checker');
  assert.ok(extension);
  await extension.activate();

  const folder = vscode.workspace.workspaceFolders[0],
    css = await vscode.workspace.openTextDocument(vscode.Uri.joinPath(folder.uri, 'sample.css'));
  await vscode.window.showTextDocument(css);
  await vscode.commands.executeCommand('slThemeTokens.createReport');
  let report = vscode.window.activeTextEditor.document.getText();
  assert.match(report, /sample\.css:3:16/);
  assert.match(report, /--sl-missing is not defined/);
  assert.match(report, /Found 1 unresolved token reference/);

  const theme = await vscode.workspace.openTextDocument(
      vscode.Uri.joinPath(folder.uri, 'theme.css')
    ),
    edit = new vscode.WorkspaceEdit();
  edit.insert(theme.uri, new vscode.Position(2, 0), '  --sl-missing: 2px;\n');
  assert.ok(await vscode.workspace.applyEdit(edit));
  await vscode.commands.executeCommand('slThemeTokens.createReport');
  report = vscode.window.activeTextEditor.document.getText();
  assert.match(report, /Found 0 unresolved token reference/);
  assert.doesNotMatch(report, /--sl-missing is not defined/);
  console.log('SL Theme Tokens integration test passed');
}

module.exports = { run };
