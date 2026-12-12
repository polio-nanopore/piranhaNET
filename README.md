# piranhaNET
Typescript user interface for [piranha](https://github.com/polio-nanopore/piranha) on desktop and web.

### :wrench: This is a work in progress. :wrench:

This repo provides a Typescript front end for [piranha](https://github.com/polio-nanopore/piranha), which can be built and distributed as an [Electron](https://www.electronjs.org/)
application, or deployed as a web application.

This monorepo contains the following components in its directories.

* `piranha-apps` - npm root and source for both the Electron and web applications. See its [README](/piranha-apps/README.md) for details. This directory containing the following notable sub-directories:
  * `svelte-app` - the front end svelte application code used by both applications
  * `piranha-electron` - the electron wrapper for `svelte-app`. Its vite config file is `electron.vite.config.ts`. It runs Piranha from its main thread by launching the Piranha docker container. 
  * `piranha-web` - the web app wrapper for `svelte-app`. Its vite config file is `web.vite.config.ts`.
* `piranha-api` - source for PiranhaNET API, a Python FastAPI, used by the web app. It runs in a docker container based on the [Piranha](https://github.com/polio-nanopore/piranha) container. See its [README](/piranha-api/README.md) for details. 


## Architecture

PiranhaNET runs in two modes: Electron and Web. Both modes use the same [svelte](https://svelte.dev/) app front end to provide the user interface. 
While much of the front end functionality is shared between modes, the svelte app is implemented to accommodate the differences required by some aspects of 
running as a web or electron front end.

Both modes need to run [Piranha](https://github.com/polio-nanopore/piranha), which is implemented as a Python command line tool, 
and provides a docker image for easy running.

![PiranhaNET Electron Architecture](/diagrams/PiranhaNET%20Electron%20architecture.drawio.png)

In Electron mode, PiranhaNET is a desktop [Electron](https://www.electronjs.org/) application which can be installed and 
run on Linux or Windows computers. The svelte app runs in Electron's renderer thread and communicates with the Electron main thread 
for any functionality requiring native OS access, such as opening file dialogs or local files. Code in the main thread runs 
Piranha itself by starting its docker container for each run, bind mounting the container's volumes for input and output 
files at the locations selected by the user. The docker container needs to be started for each run because it expects the input and output folders to be mounted as volumes and these may differ per run. After the run completes, the front end can ask the main thread to open the local output files directly, 
in the browser or native file explorer.

![PiranhaNET Web Architecture](/diagrams/PiranhaNET%20Web%20architecture.drawio.png)

In Web mode, the same svelte front end is deployed with a minimal piranha-web app wrapper (for bootstrapping) in a docker 
container. To run piranha, it communicates with PiranhaNET API. This is implemented in Python using FastAPI, and is deployed 
as a docker container which is based on Piranha's own container. It therefore has direct access to Piranha, which it runs as a subprocess.

To send input and output files between the front end and API, they are zipped in both directions. The svelte app zips input 
files to send to the API, which unzips and saves them locally in the container, passing this local path to Piranha on run. 
On run completion, the API zips the run's output folder which the svelte app downloads as a zipfile, which the user can subsequently 
unzip and browse.

When deployed, there will also be an nginx proxy container giving access to both the front end and API (not shown in the diagram).

Some details to note on the two modes:
- In both modes, Piranha output logs are streamed to the svelte front end and displayed to the user.
- There is an initialisation step, `initialiseStore`, when the top level `App` is first mounted which determines the running mode, and all other setup. A utility method `isWeb` in the store is used throughout the svelte app to switch mode functionality as required.
- One key step in this initialisation is setting up the correct provider class (either `PiranhaWebProvider` or `PiranhaElectronProvider`) which will be used to communicate with either the Python API (in web mode) or Electron main thread (in electron mode). 
- Some run settings are not relevant when running in web mode, as they relate to local output, e.g. the overwrite output checkbox. Settings types and validation are therefore slightly different between the modes.
- The `FileSelect` component is adapted to either handle opening native dialogs via the electron main thread, or standard web dialogs to select files and folders. When selecting the MinKnow folder, we need to know the internal folder structure so that we can assemble the archive with the structure retained (this is required to run Piranha), so we include the `webkitdirectory` attribute to provide this information. This shows a confirmation warning in the browser by default.
- Each mode shows a different UI to access results. In Electron mode, there are buttons to open the report in browser or open the output folder in native file explorer. In web mode, there is a button to download the output zip. The main report in the output zip file contains local links to other report files for the individual samples. These are relative links, and they work for the downloaded reports.

## Quick start

Prerequisites:
- Docker
- Node 24 (see [.nvmrc](/piranha-apps/.nvmrc) for exact version used on CI)
- bash
- uv (for web mode API)

### Electron mode

Run `./scripts/run-electron`.

### Web mode
Run the API with: `./scripts/run-api`.
Run the web front end with: `./scripts/run-web`.

Stop the API with: `./scripts/stop-api`.

## Piranha version

PiranhaNET is pinned to a Piranha version. For the Electron app, this is defined in the `piranhaVersion` property in [package.json](/piranha-apps/package.json), which is used to specify the Piranha docker image which will be used by the Electron main thread. For the web app, the Piranha version is defined by the base Piranha docker image for the api's [Dockerfile](/piranha-api/Dockerfile). The expected Piranha version for both apps is tested by e2e tests, against the package.json value, so we should be flagged by test failures if these get out of sync.

## Release process
To make a release:
1. Increment the version in `./piranha-apps/package.json`
2. Create a release in the github repository. Tag the release with a version which matches the package.json version, with a "v" prefix.
3. After the release has been created, the `PiranhaNET Installers` github action will run. Check that it completes successfully. When it has
done so, the installers should be attached to the release. Currently, we are only building the Windows installer.
4. If possible, download the installer to a Windows machine and check that PiranhaNET installs and runs correctly. 