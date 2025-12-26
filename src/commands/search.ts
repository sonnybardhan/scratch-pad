import * as vscode from 'vscode';
import { ScratchpadStorage } from '../storage';
import { SnippetTreeDataProvider } from '../snippetProvider';

export function registerSearchCommand(
  storage: ScratchpadStorage,
  provider: SnippetTreeDataProvider
): vscode.Disposable {
  return vscode.commands.registerCommand('scratchpad.searchSnippets', async () => {
    if (!storage.isWorkspaceOpen()) {
      vscode.window.showWarningMessage('Please open a workspace folder to use Scratchpad.');
      return;
    }

    const snippets = storage.getSnippets();
    if (snippets.length === 0) {
      vscode.window.showInformationMessage('No snippets in Scratchpad to search.');
      return;
    }

    const query = await vscode.window.showInputBox({
      prompt: 'Search snippets by name or content',
      placeHolder: 'Enter search query (leave empty to clear filter)',
      value: ''
    });

    if (query === undefined) {
      return;
    }

    if (query === '') {
      provider.clearSearch();
      vscode.window.showInformationMessage('Search filter cleared.');
    } else {
      provider.setSearchQuery(query);
      const filteredSnippets = snippets.filter(s =>
        s.name.toLowerCase().includes(query.toLowerCase()) ||
        s.content.toLowerCase().includes(query.toLowerCase())
      );
      vscode.window.showInformationMessage(
        `Found ${filteredSnippets.length} snippet${filteredSnippets.length !== 1 ? 's' : ''} matching "${query}".`
      );
    }
  });
}
