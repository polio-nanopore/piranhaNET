import type { AppMode, AppState, PiranhaRunParameters } from "../types";
import { PiranhaOrientation, PiranhaProtocol } from "../types";
import { persistentSettingsStore } from "./persistentSettingsStore";

export const routerHelper = $state({
  // Whether we've initialised the router to default route "/" - we need to do this because the router in electron
  // mode defaults to window.location.pathname, which is the local file location...
  initialNavigationDone: false,
});

const defaultUserSettingsWeb = {
  userName: "",
  institute: "",
};

const defaultUserSettingsElectron = {
  ...defaultUserSettingsWeb,
  outputFolderPath: "",
};

const defaultRunSettingsWeb = {
  protocol: PiranhaProtocol.Stool,
  positiveControl: "",
  negativeControl: "",
};

const defaultRunSettingsElectron = {
  ...defaultRunSettingsWeb,
  phyloDataFolderPath: ""
};

export const defaultPiranhaOutputSettingsWeb = {
  orientation: PiranhaOrientation.Vertical,
  outputPrefix: "analysis",
  outputIntermediateFiles: false,
  allMetadataToHeader: false,
};

export const defaultPiranhaOutputSettingsElectron = {
  ...defaultPiranhaOutputSettingsWeb,
  overwriteOutput: false,
  dateStamp: false,
};

export const settings = $state({});

export const appState: AppState = $state({
  mode: null,
  apiUrl: null,
  doneInitialValidate: false,
  doneInitialSubmit: false,
  availableSampleNames: []
});

// When in webmode, we keep references to the uploaded files themselves separately from the name strings displayed
// and used for validation. These are bound to the file selects.
export const webFiles = $state({
  samplesFileList: null,
  minknowFileList: null,
});

// We retain the path parameters in web mode in the parameters objects for display and validation, but we also use
// FileList value to pass to the API - this is handled in the component
export const defaultRunParameters = (): PiranhaRunParameters => ({
  runName: "",
  notes: "",
  samplesFilePath: "",
  minKnowFolderPath: "",
  threads: 10,
});

export const runParameters: PiranhaRunParameters = $state(
  defaultRunParameters(),
);

export const isWeb = (): boolean => appState.mode === "web";

export const initialiseStore = (mode: AppMode, apiUrl?: string): void => {
  appState.mode = mode;
  appState.apiUrl = apiUrl;

  const userSettings =
    persistentSettingsStore.loadUserSettings() ??
    (isWeb() ? defaultUserSettingsWeb : defaultUserSettingsElectron);

  const runSettings =
    persistentSettingsStore.loadRunSettings() ??
    (isWeb() ? defaultRunSettingsWeb : defaultRunSettingsElectron);

  const defaultPiranhaOutputSettings = isWeb()
    ? defaultPiranhaOutputSettingsWeb
    : defaultPiranhaOutputSettingsElectron;

  const modeSettings = {
    ...userSettings,
    ...runSettings,
    ...defaultPiranhaOutputSettings,
  };
  Object.entries(modeSettings).forEach(([key, value]) => {
    settings[key] = value;
  });
};
