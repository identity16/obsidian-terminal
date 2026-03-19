import { ItemView, WorkspaceLeaf } from "obsidian";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import * as path from "path";
import { PtySession } from "./PtySession";

export const VIEW_TYPE_TERMINAL = "terminal-panel";

export class TerminalView extends ItemView {
  private terminal: Terminal | null = null;
  private fitAddon: FitAddon | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private removeDataListener: (() => void) | null = null;
  private removeExitListener: (() => void) | null = null;

  constructor(leaf: WorkspaceLeaf) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE_TERMINAL;
  }

  getDisplayText(): string {
    return "Terminal";
  }

  getIcon(): string {
    return "terminal";
  }

  private getPlugin(): any {
    return (this.app as any).plugins.plugins["obsidian-terminal"];
  }

  async onOpen(): Promise<void> {
    const container = this.contentEl;
    container.empty();
    container.addClass("terminal-view-container");

    const termDiv = container.createDiv({ cls: "terminal-wrapper" });

    this.fitAddon = new FitAddon();
    this.terminal = new Terminal({
      fontSize: 14,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      cursorBlink: true,
      scrollback: 5000,
    });

    this.terminal.loadAddon(this.fitAddon);
    this.terminal.open(termDiv);

    setTimeout(() => this.fitAddon?.fit(), 50);

    const plugin = this.getPlugin();
    if (!plugin) return;

    // 세션이 없거나 죽었으면 새로 시작
    if (!plugin.session || !plugin.session.alive) {
      plugin.session = new PtySession();

      const pluginPath = path.join(
        (this.app.vault.adapter as any).basePath,
        ".obsidian",
        "plugins",
        "obsidian-terminal"
      );
      const vaultPath = (this.app.vault.adapter as any).basePath;
      const cols = this.terminal.cols || 80;
      const rows = this.terminal.rows || 24;

      const err = plugin.session.start(pluginPath, vaultPath, cols, rows);
      if (err) {
        this.terminal.write(`[${err}]\r\n`);
        return;
      }

      // 새 세션 시작 시 초기 명령어 실행
      const initCmd = plugin.settings?.initCommand;
      if (initCmd) {
        // 셸이 준비될 시간을 약간 두고 명령어 전송
        setTimeout(() => {
          plugin.session?.write(initCmd + "\n");
        }, 300);
      }
    } else {
      // 기존 세션 재연결 — 이전 출력 복원
      const buffer = plugin.session.getOutputBuffer();
      if (buffer) {
        this.terminal.write(buffer);
      }
      // 현재 터미널 크기에 맞춰 pty 리사이즈
      const cols = this.terminal.cols || 80;
      const rows = this.terminal.rows || 24;
      plugin.session.resize(cols, rows);
    }

    const session: PtySession = plugin.session;

    // pty output → xterm
    this.removeDataListener = session.onData((data: string) => {
      this.terminal?.write(data);
    });

    // xterm input → pty
    this.terminal.onData((data: string) => {
      session.write(data);
    });

    // 프로세스 종료 처리
    this.removeExitListener = session.onExit((code: number) => {
      this.terminal?.write(`\r\n[Process exited with code ${code}]\r\n`);
    });

    // 리사이즈 처리
    this.resizeObserver = new ResizeObserver(() => {
      if (this.fitAddon && this.terminal) {
        this.fitAddon.fit();
        session.resize(this.terminal.cols, this.terminal.rows);
      }
    });
    this.resizeObserver.observe(termDiv);
  }

  async onClose(): Promise<void> {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    // 리스너만 해제 — pty는 살려둠
    this.removeDataListener?.();
    this.removeDataListener = null;
    this.removeExitListener?.();
    this.removeExitListener = null;

    this.terminal?.dispose();
    this.terminal = null;
    this.fitAddon = null;
  }
}
