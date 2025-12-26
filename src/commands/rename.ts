import * as vscode from 'vscode';
import { ScratchpadStorage } from '../storage';
import { SnippetTreeDataProvider } from '../snippetProvider';
import { SnippetItem } from '../snippetItem';

export function registerRenameCommand(
  storage: ScratchpadStorage,
  provider: SnippetTreeDataProvider
): vscode.Disposable {
  return vscode.commands.registerCommand('scratchpad.renameSnippet', async (item?: SnippetItem) => {
    if (!storage.isWorkspaceOpen()) {
      vscode.window.showWarningMessage('Please open a workspace folder to use Scratchpad.');
      return;
    }

    let snippetId: string | undefined;
    let currentName: string | undefined;

    if (item && item.snippet) {
      snippetId = item.snippet.id;
      currentName = item.snippet.name;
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
        placeHolder: 'Select a snippet to rename',
        matchOnDescription: true,
        matchOnDetail: true
      });

      if (!selected) {
        return;
      }

      snippetId = selected.snippetId;
      currentName = selected.snippetName;
    }

    const newName = await vscode.window.showInputBox({
      prompt: 'Enter a new name for the snippet',
      value: currentName,
      placeHolder: 'Snippet name',
      validateInput: (value) => {
        if (!value || !value.trim()) {
          return 'Name cannot be empty';
        }
        if (value.length > 100) {
          return 'Name cannot exceed 100 characters';
        }
        return null;
      }
    });

    if (!newName || newName === currentName) {
      return;
    }

    const success = await storage.updateSnippet(snippetId!, { name: newName.trim() });
    if (success) {
      provider.refresh();
      vscode.window.showInformationMessage(`Renamed snippet to "${newName.trim()}".`);
    } else {
      vscode.window.showErrorMessage('Failed to rename snippet.');
    }
  });
}
