import * as vscode from 'vscode';
import { Snippet } from './types';
import { getRelativeTime } from './utils/time';
import { getLanguageIcon } from './utils/language';

export class SnippetItem extends vscode.TreeItem {
  constructor(
    public readonly snippet: Snippet,
    private readonly showTimestamp: boolean,
    private readonly showCharCount: boolean
  ) {
    super(snippet.name, vscode.TreeItemCollapsibleState.None);

    this.id = snippet.id;
    this.contextValue = snippet.isPinned ? 'pinnedSnippet' : 'snippet';

    this.description = this.buildDescription();
    this.tooltip = this.buildTooltip();
    this.iconPath = this.getIcon();

    this.command = {
      command: 'scratchpad.viewSnippet',
      title: 'View Snippet',
      arguments: [this]
    };
  }

  private buildDescription(): string {
    const parts: string[] = [];

    const preview = this.snippet.content
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 50);

    if (preview.length < this.snippet.content.replace(/\s+/g, ' ').trim().length) {
      parts.push(`${preview}...`);
    } else {
      parts.push(preview);
    }

    return parts.join(' ');
  }

  private buildTooltip(): vscode.MarkdownString {
    const md = new vscode.MarkdownString();
    md.isTrusted = true;

    md.appendMarkdown(`**${this.snippet.name}**\n\n`);

    if (this.snippet.isPinned) {
      md.appendMarkdown('$(pin) Pinned\n\n');
    }

    md.appendMarkdown(`**Language:** ${this.snippet.language}\n\n`);

    if (this.showTimestamp) {
      md.appendMarkdown(`**Created:** ${getRelativeTime(this.snippet.timestamp)}\n\n`);
    }

    if (this.showCharCount) {
      md.appendMarkdown(`**Characters:** ${this.snippet.characterCount.toLocaleString()}\n\n`);
    }

    md.appendMarkdown('---\n\n');
    md.appendCodeblock(this.snippet.content.substring(0, 500), this.snippet.language);

    if (this.snippet.content.length > 500) {
      md.appendMarkdown('\n\n*... (truncated)*');
    }

    return md;
  }

  private getIcon(): vscode.ThemeIcon {
    if (this.snippet.isPinned) {
      return new vscode.ThemeIcon('pinned', new vscode.ThemeColor('charts.yellow'));
    }
    return getLanguageIcon(this.snippet.language);
  }
}
