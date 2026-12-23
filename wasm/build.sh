#!/usr/bin/env bash
# Rebuild js/poisson.js from the Numerical-PDE source.
#   wasm/build.sh path/to/Numerical-PDE
# Needs Emscripten (em++) on the PATH.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
gui="$(cd "$1" && pwd)/src/compare/gui"
# The colour bar's numbers are drawn on top of the bar, where they can't be read.
# Move them beside it in a temporary copy. The repository itself is not changed.
fixed="$(mktemp -d)"
trap 'rm -rf "$fixed"' EXIT
sed 's/fl_draw(buf, cx - 4, \(.*\), cw + 44, 12/fl_draw(buf, cx + cw + 5, \1, 48, 12/' "$gui/HeatmapView.cpp" > "$fixed/HeatmapView.cpp"

em++ -std=c++17 -O2 -I"$here" -iquote "$gui" \
  "$gui/main.cpp" "$gui/CompareWindow.cpp" "$fixed/HeatmapView.cpp" "$here/fltk_web.cpp" \
  --pre-js "$here/ui.js" \
  -sMODULARIZE -sEXPORT_NAME=createPoisson -sENVIRONMENT=web \
  -sSINGLE_FILE -sALLOW_MEMORY_GROWTH -sEXIT_RUNTIME=0 \
  -o "$here/../js/poisson.js"
