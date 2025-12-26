# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build Commands

```bash
npm run compile      # TypeScript compilation
npm run watch        # Watch mode for development
npm run lint         # ESLint with TypeScript support
```

To test the extension, press `F5` in VS Code to launch Extension Development Host.

## Architecture

This is a VS Code extension that provides a persistent clipboard manager for code snippets, stored per-workspace in `.vscode/scratchpad.json`.

### Layered Structure

```
src/
├── extension.ts          # Entry point: activation, subscriptions, event handling
├── storage.ts            # Data persistence and CRUD operations
├── snippetProvider.ts    # TreeDataProvider for sidebar view
├── snippetItem.ts        # TreeItem model for rendering
├── types.ts              # TypeScript interfaces
├── commands/             # One file per command, each exports registerXCommand()
└── utils/                # Language detection, time formatting, gitignore helpers
```

### Data Flow

```
User Action → Command Handler → Storage Layer → File System → Provider Refresh → UI Update
```

### Key Patterns

- **Storage singleton**: `ScratchpadStorage` is the single source of truth, instantiated once in `extension.ts` and passed to commands
- **Command pattern**: Each command in `commands/` exports a `register*Command(storage)` function returning a `vscode.Disposable`
- **Event-driven UI**: `SnippetTreeDataProvider` uses `EventEmitter` to trigger tree refreshes after data changes

### Storage Format

Snippets are stored in `.vscode/scratchpad.json` with this structure:
- `snippets[]`: Array with id, name, content, language, createdAt, pinned, characterCount
- `lastCleanup`: Timestamp for cleanup tracking
- `snoozeCleanup`: Boolean to delay cleanup prompts
- `version`: Schema version for future migrations

### Configuration

Settings are defined in `package.json` under `contributes.configuration` and accessed via `vscode.workspace.getConfiguration('scratchpad')` in `storage.ts`.
