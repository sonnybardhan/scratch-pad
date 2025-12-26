import * as vscode from 'vscode';
import { ScratchpadStorage } from '../storage';
import { SnippetItem } from '../snippetItem';
import { getRelativeTime } from '../utils/time';
import { getDisplayLanguage } from '../utils/language';

export function registerViewCommand(
  storage: ScratchpadStorage
): vscode.Disposable {
  return vscode.commands.registerCommand('scratchpad.viewSnippet', async (item?: SnippetItem) => {
    if (!storage.isWorkspaceOpen()) {
      vscode.window.showWarningMessage('Please open a workspace folder to use Scratchpad.');
      return;
    }

    let snippetId: string | undefined;

    if (item && item.snippet) {
      snippetId = item.snippet.id;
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
        snippetId: s.id
      }));

      const selected = await vscode.window.showQuickPick(quickPickItems, {
        placeHolder: 'Select a snippet to view',
        matchOnDescription: true,
        matchOnDetail: true
      });

      if (!selected) {
        return;
      }

      snippetId = selected.snippetId;
    }

    const snippet = storage.getSnippetById(snippetId!);
    if (!snippet) {
      vscode.window.showErrorMessage('Snippet not found.');
      return;
    }

    const header = [
      `// Scratchpad: ${snippet.name}`,
      `// Language: ${getDisplayLanguage(snippet.language)}`,
      `// Created: ${getRelativeTime(snippet.timestamp)}`,
      `// Characters: ${snippet.characterCount.toLocaleString()}`,
      snippet.isPinned ? '// Status: Pinned' : '',
      '//',
      ''
    ].filter(Boolean).join('\n');

    const content = header + snippet.content;

    const doc = await vscode.workspace.openTextDocument({
      content,
      language: snippet.language
    });

    await vscode.window.showTextDocument(doc, {
      preview: true,
      preserveFocus: false
    });
  });
}
