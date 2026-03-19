import * as path from "path";

interface IPty {
  onData: (callback: (data: string) => void) => void;
  onExit: (callback: (e: { exitCode: number }) => void) => void;
  write: (data: string) => void;
  resize: (cols: number, rows: number) => void;
  kill: () => void;
  pid: number;
}

interface NodePtyModule {
  spawn: (
    shell: string,
    args: string[],
    options: {
      name?: string;
      cols?: number;
      rows?: number;
      cwd?: string;
      env?: Record<string, string>;
    }
  ) => IPty;
}

const OUTPUT_BUFFER_MAX = 100_000; // 최근 출력 버퍼 최대 길이

export class PtySession {
  private pty: IPty | null = null;
  private _alive = false;
  private outputBuffer = "";
  private dataListeners: Array<(data: string) => void> = [];
  private exitListeners: Array<(code: number) => void> = [];

  get alive(): boolean {
    return this._alive;
  }

  /** 세션 시작. 이미 살아있으면 무시. */
  start(pluginPath: string, cwd: string, cols: number, rows: number): string | null {
    if (this._alive) return null;

    let nodePty: NodePtyModule;
    try {
      const electronRequire = (window as any).require;
      const nodePtyPath = path.join(pluginPath, "node_modules", "node-pty");
      nodePty = electronRequire(nodePtyPath);
    } catch (err) {
      return `Failed to load node-pty: ${(err as Error).message}`;
    }

    const shell = process.env.SHELL || "/bin/zsh";

    try {
      this.pty = nodePty.spawn(shell, [], {
        name: "xterm-256color",
        cols,
        rows,
        cwd,
        env: process.env as Record<string, string>,
      });
    } catch (err) {
      return `Failed to start shell: ${(err as Error).message}`;
    }

    this._alive = true;
    this.outputBuffer = "";

    this.pty.onData((data: string) => {
      // 버퍼에 저장
      this.outputBuffer += data;
      if (this.outputBuffer.length > OUTPUT_BUFFER_MAX) {
        this.outputBuffer = this.outputBuffer.slice(-OUTPUT_BUFFER_MAX);
      }
      // 리스너에 전달
      for (const fn of this.dataListeners) {
        fn(data);
      }
    });

    this.pty.onExit((e: { exitCode: number }) => {
      this._alive = false;
      for (const fn of this.exitListeners) {
        fn(e.exitCode);
      }
    });

    return null;
  }

  /** xterm에서 들어온 입력을 pty에 전달 */
  write(data: string): void {
    this.pty?.write(data);
  }

  /** pty 터미널 크기 변경 */
  resize(cols: number, rows: number): void {
    this.pty?.resize(cols, rows);
  }

  /** 뷰 재연결 시 이전 출력 버퍼 반환 */
  getOutputBuffer(): string {
    return this.outputBuffer;
  }

  /** 데이터 리스너 등록. 해제 함수 반환. */
  onData(fn: (data: string) => void): () => void {
    this.dataListeners.push(fn);
    return () => {
      this.dataListeners = this.dataListeners.filter((l) => l !== fn);
    };
  }

  /** 종료 리스너 등록. 해제 함수 반환. */
  onExit(fn: (code: number) => void): () => void {
    this.exitListeners.push(fn);
    return () => {
      this.exitListeners = this.exitListeners.filter((l) => l !== fn);
    };
  }

  /** 세션 완전 종료 */
  destroy(): void {
    if (this.pty && this._alive) {
      this.pty.kill();
    }
    this.pty = null;
    this._alive = false;
    this.dataListeners = [];
    this.exitListeners = [];
    this.outputBuffer = "";
  }
}
