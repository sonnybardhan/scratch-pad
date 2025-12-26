import * as vscode from 'vscode';
import { ScratchpadStorage } from '../storage';
import { SnippetTreeDataProvider } from '../snippetProvider';
import { getRelativeTime } from '../utils/time';

export function registerCleanupCommand(
  storage: ScratchpadStorage,
  provider: SnippetTreeDataProvider
): vscode.Disposable {
  return vscode.commands.registerCommand('scratchpad.runCleanup', async () => {
    if (!storage.isWorkspaceOpen()) {
      vscode.window.showWarningMessage('Please open a workspace folder to use Scratchpad.');
      return;
    }

    const oldSnippets = storage.getOldSnippets();

    if (oldSnippets.length === 0) {
      vscode.window.showInformationMessage('No old snippets to clean up.');
      return;
    }

    const quickPickItems = oldSnippets.map(s => ({
      label: s.name,
      description: getRelativeTime(s.timestamp),
      detail: s.content.substring(0, 100).replace(/\s+/g, ' '),
      picked: true,
      snippetId: s.id
    }));

    const selected = await vscode.window.showQuickPick(quickPickItems, {
      placeHolder: `Select snippets to delete (${oldSnippets.length} old snippets found)`,
      canPickMany: true,
      matchOnDescription: true,
      matchOnDetail: true
    });

    if (!selected || selected.length === 0) {
      return;
    }

    const idsToDelete = selected.map(s => s.snippetId);
    const deletedCount = await storage.deleteSnippets(idsToDelete);

    if (deletedCount > 0) {
      await storage.updateLastCleanup();
      provider.refresh();
      vscode.window.showInformationMessage(`Deleted ${deletedCount} snippet${deletedCount !== 1 ? 's' : ''}.`);
    }
  });
}

export async function checkAndPromptCleanup(
  storage: ScratchpadStorage,
  _provider: SnippetTreeDataProvider
): Promise<void> {
  if (!storage.isWorkspaceOpen()) {
    return;
  }

  if (!storage.isCleanupDue()) {
    return;
  }

  const oldSnippets = storage.getOldSnippets();
  const config = storage.getConfig();

  const choice = await vscode.window.showInformationMessage(
    `You have ${oldSnippets.length} snippet${oldSnippets.length !== 1 ? 's' : ''} older than ${config.cleanupPeriodDays} days. Would you like to review and clean them up?`,
    'Review',
    'Snooze',
    'Dismiss'
  );

  if (choice === 'Review') {
    await vscode.commands.executeCommand('scratchpad.runCleanup');
  } else if (choice === 'Snooze') {
    await storage.snoozeCleanup();
    vscode.window.showInformationMessage(`Cleanup reminder snoozed for ${config.cleanupPeriodDays} days.`);
  }
}
