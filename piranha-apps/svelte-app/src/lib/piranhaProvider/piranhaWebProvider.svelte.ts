import { BasePiranhaProvider } from "./basePiranhaProvider.svelte.js";
import type { PiranhaError } from "./basePiranhaProvider.svelte.js";
import { SvelteURLSearchParams } from "svelte/reactivity";
import type { PiranhaRunOptionsWeb } from "../../shared/types";
import zipFiles from "../zipFiles";
import { m } from "../../paraglide/messages";

export class PiranhaWebProvider extends BasePiranhaProvider {
  private readonly _apiUrl;
  private _runId: string | null;
  private _downloadError: PiranhaError | null = $state(null);
  constructor(apiUrl: string) {
    super();
    this._apiUrl = apiUrl;
    this._runId = null;
  }

  _buildUrl(relativeUrl: string): string {
    return `${this._apiUrl}${relativeUrl}`;
  }

  get downloadError(): PiranhaError | null {
    return this._downloadError;
  }

  async getAPIVersions(): Promise<{ api: string; piranha: string }> {
    const response = await fetch(this._buildUrl("/versions"));
    if (!response.ok) {
      throw new Error(`${response.status}: ${response.statusText}.`);
    }
    return await response.json();
  }

  async runPiranha(
    options: PiranhaRunOptionsWeb,
    samplesFile: File,
    minknowFiles: FileList,
  ): Promise<void> {
    if (this._running) {
      throw new Error(m.apiErrorAlreadyRunning());
    }
    this._running = true;

    try {
      // Zip minknow file
      this.addToLog("Zipping MinKnow folder"); // Piranha logs are always in English, so be consistent with that
      const minknowZipBlob = await zipFiles(minknowFiles);

      // Upload to API
      const formData = new FormData();
      formData.append("samplesFile", samplesFile, samplesFile.name);
      formData.append("minknowZip", minknowZipBlob, "minknow.zip");

      // The lang option which is passed to Piranha selects from its available languages which can be used in its
      // output reports.
      const lang = options.lang === "fr" ? "French" : "English";
      const params = Object.entries({
        ...options,
        lang,
      }).map(([k, v]) => [k, v.toString()]);

      const queryParams = new SvelteURLSearchParams(params).toString();

      this.addToLog("Running Piranha...");
      const response = await fetch(this._buildUrl(`/run?${queryParams}`), {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}.`);
      }

      this._runId = response.headers.get("piranhanet-run-id");

      const reader = response.body?.getReader();
      if (!reader) throw new Error(m.apiErrorResponseNotReadable());

      try {
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += this._decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");

          // Process complete lines, keep potentially incomplete line in buffer
          for (let i = 0; i < lines.length - 1; i++) {
            this._log.push(lines[i]);
          }
          buffer = lines[lines.length - 1];
        }

        // Handle any remaining data
        if (buffer.trim()) {
          this.addToLog(buffer);
        }
      } finally {
        reader.releaseLock();
      }
    } catch (e) {
      const messageKey = "runError";
      const detail = e instanceof Error ? e.message : "";
      this._error = { messageKey, detail };
      this.addToLog(`${m[messageKey]()}: ${detail}`, true);
    } finally {
      this._running = false;
      this.addToLog("Piranha run finished");

      if (!this._error && !this.runSucceeded) {
        this._error = {
          messageKey: "runError",
          detail:
            "Piranha finished with unexpected error code. See log for details.",
        };
      }
    }
  }

  get runSucceeded(): boolean {
    const length = this._log.length;
    // This is always the final log line from a successful run, appended by backend after piranha finishes
    return (
      length > 1 &&
      this._log[length - 2] === "Piranha run completed with exit code 0"
    );
  }

  async downloadOutputZip(): Promise<void> {
    try {
      if (!this._runId || !this.runSucceeded) {
        throw new Error(m.apiErrorNoRunOnDownload());
      }

      const response = await fetch(this._buildUrl(`/results/${this._runId}`));
      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}.`);
      }

      const cdHeader = response.headers.get("Content-Disposition")!;
      const filename = cdHeader.match(/filename="([^"]+)"/)![1];

      const zipBlob = await response.blob();
      const blobUrl = URL.createObjectURL(zipBlob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (e) {
      const messageKey = "downloadError";
      const detail = e instanceof Error ? e.message : "";
      this._downloadError = { messageKey, detail };
    }
  }

  clearRun(): void {
    super.clearRun();
    this._downloadError = null;
    this._runId = null;
  }
}
