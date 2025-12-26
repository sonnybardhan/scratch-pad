import * as vscode from 'vscode';
import { ScratchpadStorage } from '../storage';
import { SnippetItem } from '../snippetItem';

export function registerPasteCommand(
  storage: ScratchpadStorage
): vscode.Disposable {
  return vscode.commands.registerCommand('scratchpad.pasteSnippet', async (item?: SnippetItem) => {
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
        placeHolder: 'Select a snippet to insert',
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

    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      await vscode.env.clipboard.writeText(snippet.content);
      vscode.window.showInformationMessage(`Copied "${snippet.name}" to clipboard (no active editor).`);
      return;
    }

    await editor.edit(editBuilder => {
      if (editor.selection.isEmpty) {
        editBuilder.insert(editor.selection.active, snippet.content);
      } else {
        editBuilder.replace(editor.selection, snippet.content);
      }
    });

    vscode.window.showInformationMessage(`Inserted "${snippet.name}" at cursor.`);
  });
}

export function registerCopyToClipboardCommand(
  storage: ScratchpadStorage
): vscode.Disposable {
  return vscode.commands.registerCommand('scratchpad.copyToClipboard', async (item?: SnippetItem) => {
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
        placeHolder: 'Select a snippet to copy to clipboard',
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

    await vscode.env.clipboard.writeText(snippet.content);
    vscode.window.showInformationMessage(`Copied "${snippet.name}" to clipboard.`);
  });
}
