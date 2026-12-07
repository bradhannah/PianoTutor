#!/bin/bash
# usage: sheet.sh <out.png> <budget-ms> <page.html[#hash]>...
# Renders several phone preview pages side by side in one screenshot.
S="$(cd "$(dirname "$0")" && pwd)"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
out=$1; b=$2; shift 2
frames=""; for p in "$@"; do frames="$frames<iframe src=\"$p\"></iframe>"; done
cat > "$S/preview/_sheet.html" <<H
<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#9aa0a6;overflow:hidden}body{display:flex;gap:10px}iframe{border:0;width:390px;height:${H:-844}px;flex-shrink:0}</style></head><body>$frames</body></html>
H
"$CH" --headless=new --disable-gpu --hide-scrollbars --no-first-run --no-default-browser-check --allow-file-access-from-files --user-data-dir="$S/chrome-profile" --window-size=$(( $# * 400 - 10 )),${H:-844} --virtual-time-budget=$b --screenshot="$S/preview/$out" "file://$S/preview/_sheet.html" >/dev/null 2>&1
echo "sheet $out"
