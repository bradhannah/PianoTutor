#!/bin/bash
# usage: shot.sh <mode: png|dom> <page.html[?query][#hash]> <width> <height> <budget-ms> [out.png]
S="$(cd "$(dirname "$0")" && pwd)"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
mode=$1; url="file://$S/preview/$2"; w=$3; h=$4; b=$5; out=$6
common=(--headless=new --disable-gpu --hide-scrollbars --no-first-run --no-default-browser-check --user-data-dir="$S/chrome-profile" --window-size=$w,$h --virtual-time-budget=$b)
if [ "$mode" = png ]; then "$CH" "${common[@]}" --screenshot="$S/preview/$out" "$url" >/dev/null 2>&1; echo "png $out"
else "$CH" "${common[@]}" --dump-dom "$url" 2>/dev/null | python3 -c "
import sys,re,html
d=sys.stdin.read()
m=re.search(r'<html[^>]*>',d); print('HTML', m.group(0)[:200] if m else None)
m=re.search(r'<pre id=\"log\"[^>]*>(.*?)</pre>',d,re.S); print('LOG', html.unescape(m.group(1)) if m else None)
"
fi
