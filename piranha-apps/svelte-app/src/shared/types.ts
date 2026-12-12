// TODO: These "shared" types are used by both the electron main process and the front end. Put in svelte-app for now,
// consider if rename tweak or similar would make this clearer

export interface PiranhaRunOptionsWeb {
  runName: string;
  notes: string;
  threads?: number;
  protocol: "stool" | "environmental" | "isolate";
  positiveControl?: string;
  negativeControl?: string;
  orientation: "vertical" | "horizontal";
  outputPrefix?: string;
  outputIntermediateFiles: boolean;
  allMetadataToHeader: boolean;
  userName: string;
  institute: string;
  lang: string;
}

export interface PiranhaRunOptionsElectron extends PiranhaRunOptionsWeb {
  samplesFilePath: string;
  minKnowFolderPath: string;
  outputFolderPath: string;
  overwriteOutput: boolean;
  dateStamp: boolean;
  phyloDataFolderPath?: string;
}

export type FileDialogFilters = {
  name: string;
  extensions: string[];
}[];

export interface FileDialogOptions {
  title: string;
  defaultPath: string;
  selectFolder: boolean;
  filters?: FileDialogFilters;
}

export interface PiranhaElectronWindowAPI {
  runPiranha: (options: PiranhaRunOptionsElectron) => Promise<string>;
  cancelRun: (abortId: string) => void;
  showFileDialog: (options: FileDialogOptions) => Promise<string | null>;
  readTextFile: (path: string) => Promise<string>;
  openRunReport: (
    outputFolderBasePath: string,
    runOutputFolderName: string,
  ) => Promise<void>;
  openRunOutputFolder: (
    outputFolderBasePath: string,
    runOutputFolderName: string,
  ) => Promise<void>;
  onInitialized: (callback: () => void) => void;
  onChunk: (callback: (chunk: ArrayBuffer) => void) => void;
  onEnd: (callback: () => Promise<void>) => void;
  onError: (callback: (messageKey: string, detail: string) => void) => void;
  onRunCancelled: (callback: () => void) => void;
}
