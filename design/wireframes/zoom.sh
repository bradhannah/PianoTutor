#!/bin/bash
# usage: zoom.sh <page.html[#hash]> <x> <y> <w> <h> <scale> <out.png> [budget] [winw] [winh]
# Renders a preview page and captures the region x,y,w,h (CSS px) magnified by scale.
S="$(cd "$(dirname "$0")" && pwd)"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
page=$1; x=$2; y=$3; w=$4; h=$5; k=$6; out=$7; b=${8:-4000}; ww=${9:-500}; wh=${10:-844}
cat > "$S/preview/_zoom.html" <<H
<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden;background:#fff}iframe{border:0;width:${ww}px;height:${wh}px;transform-origin:0 0;transform:scale($k) translate(-${x}px,-${y}px)}</style></head><body><iframe src="$page"></iframe></body></html>
H
"$CH" --headless=new --disable-gpu --hide-scrollbars --no-first-run --no-default-browser-check --allow-file-access-from-files --user-data-dir="$S/chrome-profile" --window-size=$(python3 -c "print(int($w*$k))"),$(python3 -c "print(int($h*$k))") --virtual-time-budget=$b --screenshot="$S/preview/$out" "file://$S/preview/_zoom.html" >/dev/null 2>&1
echo "zoom $out"
