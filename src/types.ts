export interface Snippet {
  id: string;
  name: string;
  content: string;
  language: string;
  timestamp: number;
  isPinned: boolean;
  characterCount: number;
}

export interface ScratchpadData {
  snippets: Snippet[];
  lastCleanup: number;
  cleanupSnoozedUntil?: number;
  version: number;
}

export interface ScratchpadConfig {
  maxSnippets: number;
  maxSnippetSize: number;
  cleanupPeriodDays: number;
  showTimestamps: boolean;
  showCharacterCount: boolean;
  warningThreshold: number;
}

export const DEFAULT_SCRATCHPAD_DATA: ScratchpadData = {
  snippets: [],
  lastCleanup: Date.now(),
  version: 1
};

export const STORAGE_FILE_NAME = 'scratchpad.json';
export const VSCODE_FOLDER = '.vscode';
