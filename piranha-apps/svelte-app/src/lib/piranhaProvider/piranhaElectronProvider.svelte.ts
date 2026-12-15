import {
  BasePiranhaProvider,
  type MessageKey,
} from "./basePiranhaProvider.svelte.js";
import type {
  PiranhaElectronWindowAPI,
  PiranhaRunOptionsElectron,
} from "../../shared/types";
import { m } from "../../paraglide/messages";
import type { SimpleTranslation } from "../../types";

export class PiranhaElectronProvider extends BasePiranhaProvider {
  private _initialized = $state(false);
  private _options: PiranhaRunOptionsElectron | null = $state(null);
  // The specific output subfolder for this run (not the top level output folder which is set in _options). We
  // discover this by regexing the log output
  private _runOutputSubfolderName = $state("");
  private _cancelling = $state(false);
  private _abortId = "";
  private readonly _windowAPI = window.api as PiranhaElectronWindowAPI;

  constructor() {
    super();

    this._windowAPI?.onInitialized(() => {
      this._initialized = true;
    });
    this._windowAPI?.onChunk((chunk) => {
      const textChunk = this._decoder.decode(chunk, { stream: true });
      const lines = textChunk.split("\n");
      this._log.push(...lines);
    });
    this._windowAPI?.onEnd(async () => {
      this._log.push("Piranha run finished");
      await this.findOutputFolderFromLog();
      this._running = false;
    });
    this._windowAPI?.onError((messageKey, detail) => {
      const key = messageKey as MessageKey;
      this._error = { messageKey: key, detail };
      this.addToLog(`${(m[key] as SimpleTranslation)()}: ${detail}`, true);
    });
    this._windowAPI?.onRunCancelled(() => {
      this._cancelling = false;
      this._running = false;
      this._error = { messageKey: "runCancelled", detail: "" };
      this.addToLog(m.runCancelled(), true);
    });
  }

  get initialized(): boolean {
    return this._initialized;
  }

  get runSucceeded(): boolean {
    return !!this._runOutputSubfolderName;
  }

  get cancelling(): boolean {
    return this._cancelling;
  }

  private async findOutputFolderFromLog(): Promise<void> {
    // Find local report path from docker volume path written in log, if run was successful
    const fullLog = this._log.join("\n");
    const match = fullLog.match(
      /\/data\/run_data\/output\/(.*?)\/report\.html/,
    );
    if (match) {
      this._runOutputSubfolderName = match[1];
    }
  }

  async runPiranha(options: PiranhaRunOptionsElectron): Promise<void> {
    if (this._running) {
      throw new Error(m.apiErrorAlreadyRunning());
    }
    this._log = [];
    this._options = options;
    this._abortId = await this._windowAPI.runPiranha(options);
    this._running = true;
  }

  clearRun(): void {
    super.clearRun();
    this._options = null;
    this._runOutputSubfolderName = "";
    this._cancelling = false;
    this._abortId = "";
  }

  cancelRun(): void {
    this._cancelling = true;
    this._windowAPI.cancelRun(this._abortId);
  }

  async openRunReport(): Promise<void> {
    if (!this._options) {
      // This shouldn't happen
      throw Error("Options not set in provider");
    }
    await this._windowAPI.openRunReport(
      this._options.outputFolderPath,
      this._runOutputSubfolderName,
    );
  }

  async openRunOutputFolder(): Promise<void> {
    if (!this._options) {
      throw Error("Options not set in provider");
    }
    await this._windowAPI.openRunOutputFolder(
      this._options.outputFolderPath,
      this._runOutputSubfolderName,
    );
  }

  async readTextFile(path: string): Promise<string> {
    return await this._windowAPI.readTextFile(path);
  }
}
