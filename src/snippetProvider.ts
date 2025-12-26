import * as vscode from 'vscode';
import { ScratchpadStorage } from './storage';
import { SnippetItem } from './snippetItem';

export class SnippetTreeDataProvider implements vscode.TreeDataProvider<SnippetItem> {
  private _onDidChangeTreeData: vscode.EventEmitter<SnippetItem | undefined | null | void> =
    new vscode.EventEmitter<SnippetItem | undefined | null | void>();
  readonly onDidChangeTreeData: vscode.Event<SnippetItem | undefined | null | void> =
    this._onDidChangeTreeData.event;

  private searchQuery: string = '';

  constructor(private storage: ScratchpadStorage) {}

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  setSearchQuery(query: string): void {
    this.searchQuery = query.toLowerCase().trim();
    this.refresh();
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.refresh();
  }

  getTreeItem(element: SnippetItem): vscode.TreeItem {
    return element;
  }

  getChildren(_element?: SnippetItem): Thenable<SnippetItem[]> {
    if (!this.storage.isWorkspaceOpen()) {
      return Promise.resolve([]);
    }

    const config = this.storage.getConfig();
    let snippets = this.storage.getSnippets();

    if (this.searchQuery) {
      snippets = snippets.filter(snippet =>
        snippet.name.toLowerCase().includes(this.searchQuery) ||
        snippet.content.toLowerCase().includes(this.searchQuery)
      );
    }

    const items = snippets.map(
      snippet => new SnippetItem(
        snippet,
        config.showTimestamps,
        config.showCharacterCount
      )
    );

    return Promise.resolve(items);
  }

  getParent(_element: SnippetItem): vscode.ProviderResult<SnippetItem> {
    return null;
  }
}
