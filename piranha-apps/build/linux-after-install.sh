#!/bin/bash
PIRANHA_DOCKER_IMAGE="polionanopore/piranha"
PIRANHA_VERSION="1.6.3"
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
