import * as vscode from 'vscode';

const LANGUAGE_ICONS: Record<string, string> = {
  javascript: 'symbol-method',
  typescript: 'symbol-method',
  python: 'symbol-method',
  java: 'symbol-class',
  csharp: 'symbol-class',
  cpp: 'symbol-method',
  c: 'symbol-method',
  go: 'symbol-method',
  rust: 'symbol-method',
  ruby: 'symbol-method',
  php: 'symbol-method',
  swift: 'symbol-method',
  kotlin: 'symbol-class',
  scala: 'symbol-class',
  html: 'code',
  css: 'symbol-color',
  scss: 'symbol-color',
  less: 'symbol-color',
  json: 'json',
  xml: 'code',
  yaml: 'symbol-namespace',
  markdown: 'markdown',
  sql: 'database',
  shellscript: 'terminal',
  bash: 'terminal',
  powershell: 'terminal',
  dockerfile: 'symbol-misc',
  plaintext: 'file-text',
};

export function getLanguageIcon(languageId: string): vscode.ThemeIcon {
  const iconName = LANGUAGE_ICONS[languageId.toLowerCase()] || 'file-code';
  return new vscode.ThemeIcon(iconName);
}

export function getLanguageFromEditor(editor: vscode.TextEditor | undefined): string {
  if (!editor) {
    return 'plaintext';
  }
  return editor.document.languageId || 'plaintext';
}

export function getDisplayLanguage(languageId: string): string {
  const displayNames: Record<string, string> = {
    javascript: 'JavaScript',
    typescript: 'TypeScript',
    python: 'Python',
    java: 'Java',
    csharp: 'C#',
    cpp: 'C++',
    c: 'C',
    go: 'Go',
    rust: 'Rust',
    ruby: 'Ruby',
    php: 'PHP',
    swift: 'Swift',
    kotlin: 'Kotlin',
    scala: 'Scala',
    html: 'HTML',
    css: 'CSS',
    scss: 'SCSS',
    less: 'Less',
    json: 'JSON',
    xml: 'XML',
    yaml: 'YAML',
    markdown: 'Markdown',
    sql: 'SQL',
    shellscript: 'Shell',
    bash: 'Bash',
    powershell: 'PowerShell',
    dockerfile: 'Dockerfile',
    plaintext: 'Plain Text',
  };

  return displayNames[languageId.toLowerCase()] || languageId;
}
