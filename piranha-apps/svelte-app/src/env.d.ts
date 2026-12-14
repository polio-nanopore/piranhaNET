/// <reference types="svelte" />
/// <reference types="vite/client" />

import type { PiranhaElectronWindowAPI } from "./shared/types";

declare global {
  interface Window {
    api?: PiranhaElectronWindowAPI;
  }
}

export {};
