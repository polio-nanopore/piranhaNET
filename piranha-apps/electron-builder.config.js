// NB In order to bundle the Piranha image, you must already have pulled and tarred the
// correct version of the piranha image locally with ./scripts/pull-and-tar-piranha-docker.js

import * as fs from "fs";
import * as path from "path";

const bundlePiranhaImage = process.env.BUNDLE_PIRANHA_IMAGE === "true";
const suffix = bundlePiranhaImage ? "full" : "light";

// Read piranhaVersion from package.json, and set it as an env var, which the nsh script can read
const wd = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(wd, "package.json"), "utf8"));
const piranhaVersion = pkg.piranhaVersion;
process.env.PIRANHA_VERSION = piranhaVersion;

// Generate the Linux post-install script with the Piranha version baked in
const afterInstallPath = path.join(wd, "build", "linux-after-install.sh");
if (bundlePiranhaImage) {
  fs.mkdirSync(path.dirname(afterInstallPath), { recursive: true });
  fs.writeFileSync(afterInstallPath, buildLinuxAfterInstallScript(piranhaVersion), { mode: 0o755 });
}

function buildLinuxAfterInstallScript(version) {
  return `#!/bin/bash
PIRANHA_DOCKER_IMAGE="polionanopore/piranha"
PIRANHA_VERSION="${version}"
IMAGE_TAR="/opt/PiranhaNET/resources/piranha-docker-image.tar.gz"

# Check that Docker is installed and running
echo "Checking that Docker is available."
if ! command -v docker >/dev/null 2>&1 || ! docker info >/dev/null 2>&1; then
  echo "Docker is not installed or not running. Please install and start Docker before installing PiranhaNET." >&2
  exit 1
fi

# Skip loading if the required Piranha image version is already present
if docker image inspect "$PIRANHA_DOCKER_IMAGE:$PIRANHA_VERSION" >/dev/null 2>&1; then
  exit 0
fi

echo "Loading Piranha Docker image. This may take several minutes..."
if ! docker load -i "$IMAGE_TAR"; then
  echo "Failed to load Piranha image. PiranhaNET will attempt to pull image on first run." >&2
fi
exit 0
`;
}

export default {
  appId: "org.polionanopore.piranhanet",
  productName: "PiranhaNET",
  files: ["out/**/*", "node_modules/**/*", "package.json"],
  win: {
    target: ["nsis"],
    icon: "build/icon.ico",
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: "PiranhaNET",
    include: "electron-installer-win.nsh",
    artifactName: "${productName} Setup ${version}-${os}-" + suffix + ".${ext}",
  },
  linux: {
    target: ["deb"],
    category: "Utility",
    icon: "build/icon.png",
    artifactName: "${productName}-${version}-${os}-" + suffix + ".${ext}",
    // Only ship the tarball in the full build - it will be unpacked to /opt/PiranhaNET/resources/
    extraResources: bundlePiranhaImage
      ? [{ from: "installer-resources/piranha-docker-image.tar.gz", to: "piranha-docker-image.tar.gz" }]
      : [],
  },
  deb: {
    // Only run the Docker setup step in the full build
    ...(bundlePiranhaImage ? { afterInstall: "build/linux-after-install.sh" } : {}),
  },
};
