import * as vscode from 'vscode';
import { ScratchpadStorage } from '../storage';
import { SnippetTreeDataProvider } from '../snippetProvider';
import { getLanguageFromEditor } from '../utils/language';
import { promptToAddGitignore } from '../utils/gitignore';

export function registerCopyCommand(
  context: vscode.ExtensionContext,
  storage: ScratchpadStorage,
  provider: SnippetTreeDataProvider
): vscode.Disposable {
  return vscode.commands.registerCommand('scratchpad.copyToScratchpad', async () => {
    if (!storage.isWorkspaceOpen()) {
      vscode.window.showWarningMessage('Please open a workspace folder to use Scratchpad.');
      return;
    }

    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showInformationMessage('No active editor. Please open a file and select some text.');
      return;
    }

    const selection = editor.selection;
    if (selection.isEmpty) {
      vscode.window.showInformationMessage('No text selected. Please select some text to copy to Scratchpad.');
      return;
    }

    const selectedText = editor.document.getText(selection);
    if (!selectedText.trim()) {
      vscode.window.showInformationMessage('Selected text is empty or contains only whitespace.');
      return;
    }

    const config = storage.getConfig();
    if (selectedText.length > config.maxSnippetSize) {
      const proceed = await vscode.window.showWarningMessage(
        `Selected text (${selectedText.length.toLocaleString()} chars) exceeds the maximum snippet size (${config.maxSnippetSize.toLocaleString()} chars). It will be truncated.`,
        'Truncate and Save',
        'Cancel'
      );

      if (proceed !== 'Truncate and Save') {
        return;
      }
    }

    const language = getLanguageFromEditor(editor);
    const snippetNumber = storage.getNextSnippetNumber();
    const defaultName = `Snippet ${snippetNumber}`;

    const content = selectedText.length > config.maxSnippetSize
      ? selectedText.substring(0, config.maxSnippetSize)
      : selectedText;

    const snippet = await storage.addSnippet({
      name: defaultName,
      content,
      language,
      timestamp: Date.now(),
      isPinned: false
    });

    if (snippet) {
      provider.refresh();
      vscode.window.showInformationMessage(
        `Saved "${snippet.name}" to Scratchpad (${snippet.characterCount.toLocaleString()} chars)`
      );

      await promptToAddGitignore(context);
    }
  });
}
