import * as vscode from 'vscode';
import { ScratchpadStorage } from '../storage';
import { SnippetTreeDataProvider } from '../snippetProvider';
import { SnippetItem } from '../snippetItem';

export function registerPinCommand(
  storage: ScratchpadStorage,
  provider: SnippetTreeDataProvider
): vscode.Disposable {
  return vscode.commands.registerCommand('scratchpad.pinSnippet', async (item?: SnippetItem) => {
    if (!storage.isWorkspaceOpen()) {
      vscode.window.showWarningMessage('Please open a workspace folder to use Scratchpad.');
      return;
    }

    let snippetId: string | undefined;
    let snippetName: string | undefined;
    let isPinned: boolean | undefined;

    if (item && item.snippet) {
      snippetId = item.snippet.id;
      snippetName = item.snippet.name;
      isPinned = item.snippet.isPinned;
    } else {
      const snippets = storage.getSnippets();
      if (snippets.length === 0) {
        vscode.window.showInformationMessage('No snippets in Scratchpad.');
        return;
      }

      const quickPickItems = snippets.map(s => ({
        label: s.isPinned ? `$(pin) ${s.name}` : s.name,
        description: s.isPinned ? 'Pinned' : 'Not pinned',
        detail: s.content.substring(0, 100).replace(/\s+/g, ' '),
        snippetId: s.id,
        snippetName: s.name,
        isPinned: s.isPinned
      }));

      const selected = await vscode.window.showQuickPick(quickPickItems, {
        placeHolder: 'Select a snippet to pin/unpin',
        matchOnDescription: true,
        matchOnDetail: true
      });

      if (!selected) {
        return;
      }

      snippetId = selected.snippetId;
      snippetName = selected.snippetName;
      isPinned = selected.isPinned;
    }

    const newPinnedState = !isPinned;
    const success = await storage.updateSnippet(snippetId!, { isPinned: newPinnedState });

    if (success) {
      provider.refresh();
      const action = newPinnedState ? 'Pinned' : 'Unpinned';
      vscode.window.showInformationMessage(`${action} "${snippetName}".`);
    } else {
      vscode.window.showErrorMessage('Failed to update snippet.');
    }
  });
}
