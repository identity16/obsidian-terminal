import { Notice, Plugin, WorkspaceLeaf } from "obsidian";
import { TerminalView, VIEW_TYPE_TERMINAL } from "./TerminalView";
import { PtySession } from "./PtySession";
import {
  TerminalSettings,
  DEFAULT_SETTINGS,
  TerminalSettingTab,
} from "./settings";

export default class TerminalPlugin extends Plugin {
  private originalRootDirection: string | null = null;
  session: PtySession | null = null;
  settings: TerminalSettings = DEFAULT_SETTINGS;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.registerView(
      VIEW_TYPE_TERMINAL,
      (leaf: WorkspaceLeaf) => new TerminalView(leaf)
    );

    this.addSettingTab(new TerminalSettingTab(this.app, this));

    this.addCommand({
      id: "toggle-terminal",
      name: "Toggle terminal panel",
      hotkeys: [
        {
          modifiers: ["Ctrl", "Shift"],
          key: "`",
        },
      ],
      callback: () => this.toggleTerminal(),
    });
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  onunload(): void {
    this.clearIdleTimer();
    this.session?.destroy();
    this.session = null;
    this.restoreRootDirection();
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_TERMINAL);
  }

  private clearIdleTimer(): void {
    if (this.idleTimer !== null) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
  }

  startIdleTimer(): void {
    this.clearIdleTimer();
    const timeoutMs = this.settings.idleTimeoutMin * 60 * 1000;
    if (timeoutMs <= 0) return; // 0이면 비활성화
    this.idleTimer = setTimeout(() => {
      this.session?.destroy();
      this.session = null;
      new Notice(
        `Terminal session closed due to inactivity (${this.settings.idleTimeoutMin}min).`
      );
    }, timeoutMs);
  }

  stopIdleTimer(): void {
    this.clearIdleTimer();
  }

  private restoreRootDirection(): void {
    if (this.originalRootDirection !== null) {
      const rootSplit = (this.app.workspace as any).rootSplit;
      if (rootSplit.children.length <= 1) {
        if (typeof rootSplit.setDirection === "function") {
          rootSplit.setDirection(this.originalRootDirection);
        } else {
          rootSplit.direction = this.originalRootDirection;
        }
      }
      this.originalRootDirection = null;
    }
  }

  private async toggleTerminal(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_TERMINAL);

    if (existing.length > 0) {
      existing.forEach((leaf) => leaf.detach());
      this.restoreRootDirection();
      this.startIdleTimer();
      return;
    }

    this.stopIdleTimer();

    const rootSplit = (this.app.workspace as any).rootSplit;

    this.originalRootDirection = rootSplit.direction;

    if (typeof rootSplit.setDirection === "function") {
      rootSplit.setDirection("horizontal");
    } else {
      rootSplit.direction = "horizontal";
      rootSplit.containerEl?.classList.remove("mod-vertical");
      rootSplit.containerEl?.classList.add("mod-horizontal");
    }

    const terminalLeaf: WorkspaceLeaf = (
      this.app.workspace as any
    ).createLeafInParent(rootSplit, rootSplit.children.length);

    await terminalLeaf.setViewState({
      type: VIEW_TYPE_TERMINAL,
      active: true,
    });

    this.app.workspace.revealLeaf(terminalLeaf);
  }
}
