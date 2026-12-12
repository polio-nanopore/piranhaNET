import { isWeb } from "./store.svelte";
import { piranhaProvider } from "$lib/piranhaProvider/piranhaProvider.svelte";
import { PiranhaWebProvider } from "$lib/piranhaProvider/piranhaWebProvider.svelte";
import pkg from "../../../package.json" with { type: "json" };

export interface ElectronVersions {
  piranhaNet: string;
  piranha: string;
}

export interface WebVersions {
  piranhaNetApi: string;
  piranhaNetWeb: string;
  piranha: string;
}

export type Versions = ElectronVersions | WebVersions;

export default async (): Promise<Versions> => {
  const npmVersion = pkg.version;
  // In the Electron mode, the version of piranha we use is specified by the
  // piranhaVersion in package.json, whereas in web mode, we get it from piranha
  // itself via the python API.
  if (isWeb()) {
    const apiVersions = await (
      piranhaProvider as PiranhaWebProvider
    ).getAPIVersions();
    return {
      piranhaNetApi: apiVersions.api,
      piranhaNetWeb: npmVersion,
      piranha: apiVersions.piranha,
    } as WebVersions;
  } else {
    const piranhaVersion = pkg.piranhaVersion;
    return {
      piranhaNet: npmVersion,
      piranha: piranhaVersion,
    } as ElectronVersions;
  }
};
