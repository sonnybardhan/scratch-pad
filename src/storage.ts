import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import {
  Snippet,
  ScratchpadData,
  ScratchpadConfig,
  DEFAULT_SCRATCHPAD_DATA,
  STORAGE_FILE_NAME,
  VSCODE_FOLDER
} from './types';

export class ScratchpadStorage {
  private data: ScratchpadData;
  private storagePath: string | undefined;

  constructor() {
    this.data = { ...DEFAULT_SCRATCHPAD_DATA };
    this.storagePath = this.getStoragePath();
  }

  private getStoragePath(): string | undefined {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      return undefined;
    }
    return path.join(workspaceFolders[0].uri.fsPath, VSCODE_FOLDER, STORAGE_FILE_NAME);
  }

  public getConfig(): ScratchpadConfig {
    const config = vscode.workspace.getConfiguration('scratchpad');
    return {
      maxSnippets: config.get<number>('maxSnippets', 100),
      maxSnippetSize: config.get<number>('maxSnippetSize', 50000),
      cleanupPeriodDays: config.get<number>('cleanupPeriodDays', 30),
      showTimestamps: config.get<boolean>('showTimestamps', true),
      showCharacterCount: config.get<boolean>('showCharacterCount', true),
      warningThreshold: config.get<number>('warningThreshold', 80)
    };
  }

  public async load(): Promise<void> {
    this.storagePath = this.getStoragePath();

    if (!this.storagePath) {
      this.data = { ...DEFAULT_SCRATCHPAD_DATA };
      return;
    }

    try {
      if (fs.existsSync(this.storagePath)) {
        const content = fs.readFileSync(this.storagePath, 'utf-8');
        const parsed = JSON.parse(content) as ScratchpadData;
        this.data = {
          ...DEFAULT_SCRATCHPAD_DATA,
          ...parsed,
          snippets: parsed.snippets || []
        };
      } else {
        this.data = { ...DEFAULT_SCRATCHPAD_DATA };
      }
    } catch (error) {
      console.error('Failed to load scratchpad data:', error);
      vscode.window.showWarningMessage('Failed to load scratchpad data. Starting with empty scratchpad.');
      this.data = { ...DEFAULT_SCRATCHPAD_DATA };
    }
  }

  public async save(): Promise<void> {
    if (!this.storagePath) {
      return;
    }

    try {
      const vscodeFolderPath = path.dirname(this.storagePath);
      if (!fs.existsSync(vscodeFolderPath)) {
        fs.mkdirSync(vscodeFolderPath, { recursive: true });
      }

      fs.writeFileSync(this.storagePath, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (error) {
      console.error('Failed to save scratchpad data:', error);
      vscode.window.showErrorMessage('Failed to save scratchpad data.');
    }
  }

  public getSnippets(): Snippet[] {
    return [...this.data.snippets].sort((a, b) => {
      if (a.isPinned && !b.isPinned) {return -1;}
      if (!a.isPinned && b.isPinned) {return 1;}
      return b.timestamp - a.timestamp;
    });
  }

  public getSnippetById(id: string): Snippet | undefined {
    return this.data.snippets.find(s => s.id === id);
  }

  public async addSnippet(snippet: Omit<Snippet, 'id' | 'characterCount'>): Promise<Snippet | null> {
    const config = this.getConfig();

    if (snippet.content.length > config.maxSnippetSize) {
      vscode.window.showErrorMessage(
        `Snippet exceeds maximum size of ${config.maxSnippetSize.toLocaleString()} characters.`
      );
      return null;
    }

    if (this.data.snippets.length >= config.maxSnippets) {
      vscode.window.showErrorMessage(
        `Maximum number of snippets (${config.maxSnippets}) reached. Please delete some snippets first.`
      );
      return null;
    }

    const warningThreshold = Math.floor(config.maxSnippets * (config.warningThreshold / 100));
    if (this.data.snippets.length >= warningThreshold) {
      vscode.window.showWarningMessage(
        `Your scratchpad is getting full (${this.data.snippets.length}/${config.maxSnippets} snippets).`
      );
    }

    const newSnippet: Snippet = {
      ...snippet,
      id: this.generateId(),
      characterCount: snippet.content.length
    };

    this.data.snippets.push(newSnippet);
    await this.save();
    return newSnippet;
  }

  public async updateSnippet(id: string, updates: Partial<Omit<Snippet, 'id'>>): Promise<boolean> {
    const index = this.data.snippets.findIndex(s => s.id === id);
    if (index === -1) {
      return false;
    }

    if (updates.content !== undefined) {
      const config = this.getConfig();
      if (updates.content.length > config.maxSnippetSize) {
        vscode.window.showErrorMessage(
          `Snippet exceeds maximum size of ${config.maxSnippetSize.toLocaleString()} characters.`
        );
        return false;
      }
      updates.characterCount = updates.content.length;
    }

    this.data.snippets[index] = {
      ...this.data.snippets[index],
      ...updates
    };
    await this.save();
    return true;
  }

  public async deleteSnippet(id: string): Promise<boolean> {
    const index = this.data.snippets.findIndex(s => s.id === id);
    if (index === -1) {
      return false;
    }

    this.data.snippets.splice(index, 1);
    await this.save();
    return true;
  }

  public async deleteSnippets(ids: string[]): Promise<number> {
    const initialLength = this.data.snippets.length;
    this.data.snippets = this.data.snippets.filter(s => !ids.includes(s.id));
    const deletedCount = initialLength - this.data.snippets.length;

    if (deletedCount > 0) {
      await this.save();
    }
    return deletedCount;
  }

  public async clearAll(): Promise<void> {
    this.data.snippets = [];
    await this.save();
  }

  public getOldSnippets(): Snippet[] {
    const config = this.getConfig();
    const cutoffDate = Date.now() - (config.cleanupPeriodDays * 24 * 60 * 60 * 1000);
    return this.data.snippets.filter(s => !s.isPinned && s.timestamp < cutoffDate);
  }

  public isCleanupDue(): boolean {
    if (this.data.cleanupSnoozedUntil && Date.now() < this.data.cleanupSnoozedUntil) {
      return false;
    }

    const oldSnippets = this.getOldSnippets();
    return oldSnippets.length > 0;
  }

  public async snoozeCleanup(): Promise<void> {
    const config = this.getConfig();
    this.data.cleanupSnoozedUntil = Date.now() + (config.cleanupPeriodDays * 24 * 60 * 60 * 1000);
    await this.save();
  }

  public async updateLastCleanup(): Promise<void> {
    this.data.lastCleanup = Date.now();
    this.data.cleanupSnoozedUntil = undefined;
    await this.save();
  }

  public getNextSnippetNumber(): number {
    const existingNumbers = this.data.snippets
      .map(s => {
        const match = s.name.match(/^Snippet (\d+)$/);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter(n => n > 0);

    if (existingNumbers.length === 0) {
      return 1;
    }
    return Math.max(...existingNumbers) + 1;
  }

  public isWorkspaceOpen(): boolean {
    return this.storagePath !== undefined;
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
}
