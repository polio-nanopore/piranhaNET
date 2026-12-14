import type {
  PiranhaRunOptionsElectron,
  PiranhaRunOptionsWeb,
} from "./shared/types";

export type AppMode = "web" | "electron";

export interface AppState {
  mode: AppMode | null;
  apiUrl: string | null;
  doneInitialSubmit: boolean;
  doneInitialValidate: boolean;
}

export interface WebFiles {
  samplesFileList: null | FileList;
  minknowFileList: null | FileList;
}

export interface PiranhaRunParametersCommon {
  runName: string;
  notes: string;
  threads: number;
  samplesFilePath: string;
  minKnowFolderPath: string;
}

export interface PiranhaRunParametersWeb extends PiranhaRunParametersCommon {
  samplesFile: File;
  minKnowFolder: FileList;
}

export interface PiranhaRunParametersElectron extends PiranhaRunParametersCommon {}

export enum PiranhaProtocol {
  Stool = "stool",
  Environmental = "environmental",
  Isolate = "isolate",
}

export enum PiranhaOrientation {
  Vertical = "vertical",
  Horizontal = "horizontal",
}

export interface UserSettingsCommon {
  userName: string;
  institute: string;
}

export interface UserSettingsElectron extends UserSettingsCommon {
  outputFolderPath: string;
}

export interface UserSettingsWeb extends UserSettingsCommon {}

export interface RunSettingsCommon {
  protocol: PiranhaProtocol;
  positiveControl?: string;
  negativeControl?: string;
}

export interface RunSettingsElectron extends RunSettingsCommon {
  phyloDataFolderPath?: string;
}

export interface RunSettingsWeb extends RunSettingsCommon {}

// Piranha Output Settings - unlike UserSettings and RunSettings these are not persisted between runs
export interface PiranhaSettingsCommon {
  orientation: PiranhaOrientation;
  outputPrefix?: string;
  outputIntermediateFiles: boolean;
  allMetadataToHeader: boolean;
}

export interface PiranhaSettingsElectron
  extends PiranhaSettingsCommon, UserSettingsElectron, RunSettingsElectron {
  overwriteOutput: boolean;
  dateStamp: boolean;
}

export interface PiranhaSettingsWeb
  extends PiranhaSettingsCommon, UserSettingsWeb, RunSettingsWeb {}

/**
 * Combine settings and per-run parameters to make the full Piranha options required by the electron runner
 */
export const createPiranhaRunOptionsElectron = (
  params: PiranhaRunParametersElectron,
  settings: PiranhaSettingsElectron,
  lang: string,
): PiranhaRunOptionsElectron => {
  return {
    ...params,
    ...settings,
    lang,
  };
};

/**
 * Combine settings and per-run parameters to make the full Piranha options required by the web API runner
 */
export const createPiranhaRunOptionsWeb = (
  params: PiranhaRunParametersWeb,
  settings: PiranhaSettingsWeb,
  lang: string,
): PiranhaRunOptionsWeb => {
  return {
    runName: params.runName,
    notes: params.notes,
    threads: params.threads,
    ...settings,
    lang,
  };
};
