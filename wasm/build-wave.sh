#!/usr/bin/env bash
# Rebuild js/wave-wasm.js. Needs Emscripten (em++) and a clone of
# https://github.com/aler0ux/Numerical-PDE:
#   bash wasm/build-wave.sh path/to/Numerical-PDE
set -euo pipefail
pde="${1:?usage: bash wasm/build-wave.sh path/to/Numerical-PDE}"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# SINGLE_FILE puts the wasm inside the .js, so the page also works when opened from disk.
em++ -std=c++17 -O3 -Wall -Wextra -I "$pde/src" "$here/wave.cpp" -o "$here/../js/wave-wasm.js" \
  -sMODULARIZE -sEXPORT_NAME=createWave -sENVIRONMENT=web -sSINGLE_FILE -sSINGLE_FILE_BINARY_ENCODE=0 \
  -sALLOW_MEMORY_GROWTH -sFILESYSTEM=0 --no-entry \
  -sEXPORTED_FUNCTIONS=_wave_resize,_wave_data,_wave_sources,_wave_walls,_wave_step,_wave_drop \
  -sEXPORTED_RUNTIME_METHODS=HEAPF64,HEAPU8
