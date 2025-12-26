import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { STORAGE_FILE_NAME, VSCODE_FOLDER } from '../types';

const GITIGNORE_ENTRY = `\n# Scratchpad extension data\n${VSCODE_FOLDER}/${STORAGE_FILE_NAME}\n`;
const GITIGNORE_PATTERN = new RegExp(`${VSCODE_FOLDER}/${STORAGE_FILE_NAME}`.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const PROMPTED_KEY = 'scratchpad.gitignorePrompted';

export async function promptToAddGitignore(context: vscode.ExtensionContext): Promise<void> {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    return;
  }

  const alreadyPrompted = context.workspaceState.get<boolean>(PROMPTED_KEY, false);
  if (alreadyPrompted) {
    return;
  }

  const workspacePath = workspaceFolders[0].uri.fsPath;
  const gitignorePath = path.join(workspacePath, '.gitignore');
  const gitFolderPath = path.join(workspacePath, '.git');

  if (!fs.existsSync(gitFolderPath)) {
    return;
  }

  if (fs.existsSync(gitignorePath)) {
    const content = fs.readFileSync(gitignorePath, 'utf-8');
    if (GITIGNORE_PATTERN.test(content)) {
      await context.workspaceState.update(PROMPTED_KEY, true);
      return;
    }
  }

  const choice = await vscode.window.showInformationMessage(
    'Would you like to add the scratchpad file to .gitignore?',
    'Yes',
    'No',
    'Never ask again'
  );

  if (choice === 'Yes') {
    await addToGitignore(gitignorePath);
    vscode.window.showInformationMessage('Added scratchpad file to .gitignore');
  }

  if (choice === 'Yes' || choice === 'No' || choice === 'Never ask again') {
    await context.workspaceState.update(PROMPTED_KEY, true);
  }
}

async function addToGitignore(gitignorePath: string): Promise<void> {
  try {
    let content = '';
    if (fs.existsSync(gitignorePath)) {
      content = fs.readFileSync(gitignorePath, 'utf-8');
    }

    if (!content.endsWith('\n') && content.length > 0) {
      content += '\n';
    }

    content += GITIGNORE_ENTRY.trimStart();
    fs.writeFileSync(gitignorePath, content, 'utf-8');
  } catch (error) {
    console.error('Failed to update .gitignore:', error);
    vscode.window.showWarningMessage('Failed to update .gitignore file.');
  }
}

export function isGitignoreConfigured(): boolean {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    return false;
  }

  const gitignorePath = path.join(workspaceFolders[0].uri.fsPath, '.gitignore');

  if (!fs.existsSync(gitignorePath)) {
    return false;
  }

  const content = fs.readFileSync(gitignorePath, 'utf-8');
  return GITIGNORE_PATTERN.test(content);
}
