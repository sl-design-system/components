'use strict';

const assert = require('node:assert/strict'),
  Module = require('node:module'),
  test = require('node:test');

test('registers completions and refreshes them after unsaved theme edits', async () => {
  let provider,
    documentChanged,
    themeText = ':root { --sl-color-background-grey: grey; }';
  const disposable = { dispose() {} },
    themeUri = { fsPath: '/workspace/theme.css', toString: () => '/workspace/theme.css' },
    output = { ...disposable, appendLine() {}, show() {} },
    vscode = {
      StatusBarAlignment: { Right: 1 },
      CompletionItemKind: { Variable: 1 },
      CompletionItem: class {
        constructor(label, kind) {
          this.label = label;
          this.kind = kind;
        }
      },
      CompletionList: class {
        constructor(items, isIncomplete) {
          this.items = items;
          this.isIncomplete = isIncomplete;
        }
      },
      Range: class {
        constructor(start, end) {
          this.start = start;
          this.end = end;
        }
      },
      RelativePattern: class {},
      Uri: { file: () => themeUri },
      window: {
        createTextEditorDecorationType: () => disposable,
        createStatusBarItem: () => ({ ...disposable, show() {}, hide() {} }),
        createOutputChannel: () => output,
        onDidChangeVisibleTextEditors: () => disposable,
        visibleTextEditors: []
      },
      workspace: {
        getConfiguration: () => ({
          get: key => ({ themePath: 'theme.css', tokenPrefix: '--sl-' })[key]
        }),
        getWorkspaceFolder: () => ({ uri: { fsPath: '/workspace' } }),
        createFileSystemWatcher: () => ({
          ...disposable,
          onDidChange() {},
          onDidCreate() {},
          onDidDelete() {}
        }),
        openTextDocument: async () => ({ getText: () => themeText }),
        onDidChangeConfiguration: () => disposable,
        onDidChangeTextDocument: handler => {
          documentChanged = handler;
          return disposable;
        }
      },
      languages: {
        registerCompletionItemProvider: (selector, registered, ...triggers) => {
          assert.equal(selector.language, 'css');
          assert.deepEqual(triggers, ['(', '-']);
          provider = registered;
          return disposable;
        }
      },
      commands: { registerCommand: () => disposable }
    },
    originalLoad = Module._load;
  let activate;
  try {
    Module._load = function (request, ...args) {
      return request === 'vscode' ? vscode : originalLoad.call(this, request, ...args);
    };
    ({ activate } = require('../src/extension.js'));
  } finally {
    Module._load = originalLoad;
  }

  const context = { subscriptions: [] },
    text = 'a { color: var(--sl-grey-back-old); }',
    cursor = text.indexOf('-old'),
    document = {
      uri: { fsPath: '/workspace/sample.css' },
      getText: () => text,
      offsetAt: position => position,
      positionAt: offset => offset
    };
  activate(context);
  try {
    const result = await provider.provideCompletionItems(document, cursor);
    assert.equal(result.isIncomplete, true);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].label, '--sl-color-background-grey');
    assert.equal(result.items[0].filterText, '--sl-grey-back');
    assert.equal(
      text.slice(result.items[0].range.start, result.items[0].range.end),
      '--sl-grey-back-old'
    );

    themeText = ':root { --sl-background-grey-new: grey; }';
    documentChanged({ document: { uri: themeUri } });
    const updated = await provider.provideCompletionItems(document, cursor);
    assert.deepEqual(
      updated.items.map(item => item.label),
      ['--sl-background-grey-new']
    );
  } finally {
    for (const subscription of context.subscriptions) subscription.dispose();
  }
});
