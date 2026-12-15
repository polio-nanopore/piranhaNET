import { vi } from "vitest";
import { initialisePiranhaProvider } from "../../src/lib/piranhaProvider/piranhaProvider.svelte.js";
import type { PiranhaError } from "../../src/lib/piranhaProvider/basePiranhaProvider.svelte";
import { PiranhaWebProvider } from "../../src/lib/piranhaProvider/piranhaWebProvider.svelte";
import { PiranhaElectronProvider } from "../../src/lib/piranhaProvider/piranhaElectronProvider.svelte";

export interface ProviderMock {
  initialized: boolean;
  error: PiranhaError | null;
  log: string[];
  running: boolean;
  runSucceeded: boolean;
  cancelling: boolean;
  apiVersions: { piranha: string; api: string };
  downloadError: PiranhaError | null;
}

const defaultProviderMock: ProviderMock = {
  initialized: false,
  error: null,
  log: [],
  running: false,
  runSucceeded: false,
  cancelling: false,
  apiVersions: {
    piranha: "0.1.0-test",
    api: "0.2.0-test",
  },
  downloadError: null,
};

let initialized = $state(false);
let running = $state(false);
let error = $state<PiranhaError | null>(null);
let log = $state<string[]>([]);
let runSucceeded = $state(false);
let cancelling = $state(false);
let downloadError = $state<PiranhaError | null>(null);

export const mockPiranhaProvider = async (
  values: Partial<ProviderMock>,
): Promise<PiranhaWebProvider | PiranhaElectronProvider> => {
  // initialiseStore should have been called prior to mocking the provider, as the mode
  // (web or electron) selected for the store determines the API class which is
  // initialised.
  initialisePiranhaProvider();
  initialized = values.initialized || defaultProviderMock.initialized;
  error = values.error || defaultProviderMock.error;
  log = values.log || defaultProviderMock.log;
  running = values.running || defaultProviderMock.running;
  cancelling = values.cancelling || defaultProviderMock.cancelling;
  runSucceeded = values.runSucceeded || defaultProviderMock.runSucceeded;
  downloadError = values.downloadError || defaultProviderMock.downloadError;
  const apiVersions = values.apiVersions || defaultProviderMock.apiVersions;

  const { piranhaProvider } =
    (await import("$lib/piranhaProvider/piranhaProvider.svelte")) as any;

  const spyOnProviderProp = (propName: string, value: unknown): void => {
    if (propName in piranhaProvider) {
      vi.spyOn(piranhaProvider, propName, "get").mockImplementation(
        () => value,
      );
    }
  };
  const spyOnProviderMethod = (
    methodName: string,
    implementation?: (...args: any[]) => void,
  ): void => {
    if (!implementation) {
      implementation = () => {};
    }
    if (methodName in piranhaProvider) {
      vi.spyOn(piranhaProvider, methodName).mockImplementation(implementation);
    }
  };
  spyOnProviderProp("initialized", initialized);
  spyOnProviderProp("error", error);
  spyOnProviderProp("log", log);
  spyOnProviderProp("running", running);
  spyOnProviderProp("cancelling", cancelling);
  spyOnProviderProp("runSucceeded", runSucceeded);
  spyOnProviderProp("downloadError", downloadError);

  spyOnProviderMethod("runPiranha");
  spyOnProviderMethod("clearRun");
  spyOnProviderMethod("cancelRun");
  spyOnProviderMethod("openRunReport");
  spyOnProviderMethod("openRunOutputFolder");
  spyOnProviderMethod("downloadOutputZip");
  spyOnProviderMethod("readTextFile");
  spyOnProviderMethod("getAPIVersions", () => apiVersions);

  return piranhaProvider;
};
