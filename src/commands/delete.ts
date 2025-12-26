import * as vscode from 'vscode';
import { ScratchpadStorage } from '../storage';
import { SnippetTreeDataProvider } from '../snippetProvider';
import { SnippetItem } from '../snippetItem';

export function registerDeleteCommand(
  storage: ScratchpadStorage,
  provider: SnippetTreeDataProvider
): vscode.Disposable {
  return vscode.commands.registerCommand('scratchpad.deleteSnippet', async (item?: SnippetItem) => {
    if (!storage.isWorkspaceOpen()) {
      vscode.window.showWarningMessage('Please open a workspace folder to use Scratchpad.');
      return;
    }

    let snippetId: string | undefined;
    let snippetName: string | undefined;

    if (item && item.snippet) {
      snippetId = item.snippet.id;
      snippetName = item.snippet.name;
    } else {
      const snippets = storage.getSnippets();
      if (snippets.length === 0) {
        vscode.window.showInformationMessage('No snippets in Scratchpad.');
        return;
      }

      const quickPickItems = snippets.map(s => ({
        label: s.isPinned ? `$(pin) ${s.name}` : s.name,
        description: `${s.characterCount.toLocaleString()} chars`,
        detail: s.content.substring(0, 100).replace(/\s+/g, ' '),
        snippetId: s.id,
        snippetName: s.name
      }));

      const selected = await vscode.window.showQuickPick(quickPickItems, {
        placeHolder: 'Select a snippet to delete',
        matchOnDescription: true,
        matchOnDetail: true
      });

      if (!selected) {
        return;
      }

      snippetId = selected.snippetId;
      snippetName = selected.snippetName;
    }

    const confirm = await vscode.window.showWarningMessage(
      `Are you sure you want to delete "${snippetName}"?`,
      { modal: true },
      'Delete'
    );

    if (confirm !== 'Delete') {
      return;
    }

    const success = await storage.deleteSnippet(snippetId!);
    if (success) {
      provider.refresh();
      vscode.window.showInformationMessage(`Deleted "${snippetName}".`);
    } else {
      vscode.window.showErrorMessage('Failed to delete snippet.');
    }
  });
}

export function registerClearAllCommand(
  storage: ScratchpadStorage,
  provider: SnippetTreeDataProvider
): vscode.Disposable {
  return vscode.commands.registerCommand('scratchpad.clearAll', async () => {
    if (!storage.isWorkspaceOpen()) {
      vscode.window.showWarningMessage('Please open a workspace folder to use Scratchpad.');
      return;
    }

    const snippets = storage.getSnippets();
    if (snippets.length === 0) {
      vscode.window.showInformationMessage('Scratchpad is already empty.');
      return;
    }

    const pinnedCount = snippets.filter(s => s.isPinned).length;
    let message = `Are you sure you want to delete all ${snippets.length} snippets?`;
    if (pinnedCount > 0) {
      message += ` (including ${pinnedCount} pinned snippet${pinnedCount !== 1 ? 's' : ''})`;
    }

    const confirm = await vscode.window.showWarningMessage(
      message,
      { modal: true },
      'Delete All'
    );

    if (confirm !== 'Delete All') {
      return;
    }

    await storage.clearAll();
    provider.refresh();
    vscode.window.showInformationMessage('Cleared all snippets from Scratchpad.');
  });
}
