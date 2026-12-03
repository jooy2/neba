#!/usr/bin/env bash
# Runs the integration flows on a simulator, an emulator or a device through
# `flutter drive`, and saves the screenshots they take on the host.
#
#   tool/flows.sh <device>
#
# <device> is an id or a name `flutter devices` lists. The screenshots land in
# build/screenshots/<device>/, a folder per theme. FLUTTER names the command
# to run, for another SDK: FLUTTER="fvm flutter" tool/flows.sh <device>.

set -euo pipefail

device="${1:?usage: tool/flows.sh <device>}"
flutter_command="${FLUTTER:-flutter}"

cd "$(dirname "$0")/.."

out="build/screenshots/$(printf '%s' "$device" | tr -c 'A-Za-z0-9._-' '_')"
rm -rf "$out"

# shellcheck disable=SC2086 # FLUTTER may be two words.
NEBA_SCREENSHOTS="$out" $flutter_command drive \
  --driver test_driver/integration_test.dart \
  --target integration_test/app_test.dart \
  -d "$device"

echo "Screenshots in $out"
