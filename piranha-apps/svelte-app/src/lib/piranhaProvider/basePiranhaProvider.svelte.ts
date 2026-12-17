import { m } from "../../paraglide/messages";

export type MessageKey = keyof typeof m;

export interface PiranhaError {
  messageKey: MessageKey;
  detail: string;
}

export abstract class BasePiranhaProvider {
  protected _running = $state(false);
  protected _error: PiranhaError | null = $state(null);
  protected _log: string[] = $state([]);
  protected _decoder = new TextDecoder("utf-8");

  get running(): boolean {
    return this._running;
  }

  get error(): PiranhaError | null {
    return this._error;
  }

  get log(): string[] {
    return this._log;
  }

  protected addToLog(line: string, error = false): void {
    if (error) {
      // Add error to log with ANSI colour escape sequence for red text
      this._log.push(`\x1b[1;31m${line}`);
    } else {
      this._log.push(line);
    }
  }

  clearRun(): void {
    this._log = [];
    this._error = null;
  }

  abstract get runSucceeded(): boolean;
}
