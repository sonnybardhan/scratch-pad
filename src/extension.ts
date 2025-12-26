import * as vscode from 'vscode';
import { ScratchpadStorage } from './storage';
import { SnippetTreeDataProvider } from './snippetProvider';
import {
  registerCopyCommand,
  registerPasteCommand,
  registerCopyToClipboardCommand,
  registerDeleteCommand,
  registerClearAllCommand,
  registerRenameCommand,
  registerPinCommand,
  registerCleanupCommand,
  checkAndPromptCleanup,
  registerViewCommand,
  registerSearchCommand
} from './commands';

let storage: ScratchpadStorage;
let provider: SnippetTreeDataProvider;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  console.log('Scratchpad extension is activating...');

  storage = new ScratchpadStorage();
  await storage.load();

  provider = new SnippetTreeDataProvider(storage);

  const treeView = vscode.window.createTreeView('scratchpadView', {
    treeDataProvider: provider,
    showCollapseAll: false
  });

  context.subscriptions.push(treeView);

  context.subscriptions.push(
    registerCopyCommand(context, storage, provider),
    registerPasteCommand(storage),
    registerCopyToClipboardCommand(storage),
    registerDeleteCommand(storage, provider),
    registerClearAllCommand(storage, provider),
    registerRenameCommand(storage, provider),
    registerPinCommand(storage, provider),
    registerCleanupCommand(storage, provider),
    registerViewCommand(storage),
    registerSearchCommand(storage, provider)
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('scratchpad.refresh', () => {
      storage.load().then(() => provider.refresh());
    })
  );

  const workspaceWatcher = vscode.workspace.onDidChangeWorkspaceFolders(async () => {
    await storage.load();
    provider.refresh();
  });
  context.subscriptions.push(workspaceWatcher);

  const configWatcher = vscode.workspace.onDidChangeConfiguration(async (e) => {
    if (e.affectsConfiguration('scratchpad')) {
      provider.refresh();
    }
  });
  context.subscriptions.push(configWatcher);

  if (storage.isWorkspaceOpen()) {
    updateViewWelcome(true);
  } else {
    updateViewWelcome(false);
  }

  setTimeout(() => {
    checkAndPromptCleanup(storage, provider);
  }, 5000);

  console.log('Scratchpad extension is now active!');
}

function updateViewWelcome(hasWorkspace: boolean): void {
  vscode.commands.executeCommand(
    'setContext',
    'scratchpad.hasWorkspace',
    hasWorkspace
  );
}

export function deactivate(): void {
  console.log('Scratchpad extension is deactivating...');
}
