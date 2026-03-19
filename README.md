# Obsidian Terminal

A lightweight terminal panel for [Obsidian](https://obsidian.md), inspired by VS Code's integrated terminal. Toggle a full-featured terminal at the bottom of your workspace with a single shortcut.

![Terminal Panel](assets/terminal-open.png)

## Features

- **Bottom panel layout** — Opens below the editor, just like VS Code
- **Full PTY support** — Colors, cursor movement, and interactive programs (vim, htop, etc.) work out of the box
- **Session persistence** — Close the panel and reopen it without losing your shell session or scroll history
- **Initial command** — Automatically run a command when a new session starts (e.g., `cd ~/projects`)
- **Idle timeout** — Automatically kills the session after a configurable period of inactivity to save memory
- **Toggle with a shortcut** — `Ctrl+Shift+`` opens and closes the terminal instantly

## Installation

### From Obsidian Community Plugins (Recommended)

1. Open **Settings → Community plugins → Browse**
2. Search for **"Terminal"**
3. Click **Install**, then **Enable**

### Manual Installation

1. Download `main.js`, `manifest.json`, `styles.css`, and the `node_modules/node-pty` folder from the [latest release](https://github.com/joon/obsidian-terminal/releases)
2. Create a folder: `<vault>/.obsidian/plugins/obsidian-terminal/`
3. Copy the downloaded files into it
4. Reload Obsidian and enable the plugin in **Settings → Community plugins**

> **Note:** This plugin requires `node-pty`, a native module compiled for your platform. Pre-built binaries are included in releases for macOS (arm64/x64).

## Usage

| Action | Shortcut |
|--------|----------|
| Toggle terminal | `Ctrl+Shift+`` |

- Press `Ctrl+Shift+`` to open the terminal at the bottom of the workspace
- Press it again to hide the panel (the shell session stays alive)
- The terminal starts in your **vault root directory**

You can also open the terminal from the **Command Palette** (`Cmd+P`) → "Terminal: Toggle terminal panel".

## Settings

![Settings](assets/settings.png)

| Setting | Description | Default |
|---------|-------------|---------|
| **Initial command** | Command to run when a new terminal session starts | _(empty)_ |
| **Idle timeout** | Minutes before an inactive (hidden) session is killed. Set to 0 to disable. | 30 |

## Requirements

- **Obsidian** v1.0.0+
- **macOS** (Desktop only) — uses `node-pty` native module
- Linux support is planned. Windows is not currently supported.

## Building from Source

```bash
git clone https://github.com/joon/obsidian-terminal.git
cd obsidian-terminal
npm install
npx electron-rebuild -f -w node-pty -v <ELECTRON_VERSION>
npm run build
```

Replace `<ELECTRON_VERSION>` with your Obsidian's Electron version. Check it with:

```bash
obsidian eval code="process.versions.electron"
```

## How It Works

- Uses [node-pty](https://github.com/nicknisi/node-pty) for real pseudo-terminal allocation
- Uses [xterm.js](https://xtermjs.org/) for terminal rendering
- The PTY process is managed at the plugin level, so it survives panel toggles
- The workspace root split direction is temporarily changed to `horizontal` to create the bottom panel, and restored when the terminal is closed

## License

[MIT](LICENSE)
