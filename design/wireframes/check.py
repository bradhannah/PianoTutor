import re, sys, json, html, glob, subprocess, os
from html.parser import HTMLParser
VOID = {'area','base','br','col','embed','hr','img','input','link','meta','source','track','wbr'}
HOLE = re.compile(r'\{\{(.*?)\}\}', re.S)
OKHOLE = re.compile(r'^\s*(\$?[A-Za-z_]\w*(\.\$?[A-Za-z_]\w*)*|true|false|-?\d+(\.\d+)?)\s*$')
class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True); s.stack=[]; s.errs=[]; s.tags={}
    def handle_starttag(s, tag, attrs):
        s.tags[tag]=s.tags.get(tag,0)+1
        if tag not in VOID: s.stack.append((tag, s.getpos()))
        for k,v in attrs:
            if v is None and k not in ('data-dc-script',): s.errs.append(f'valueless attr {k} on <{tag}> at {s.getpos()}')
    def handle_startendtag(s, tag, attrs):
        s.errs.append(f'self-closed <{tag}/> at {s.getpos()}')
    def handle_endtag(s, tag):
        if tag in VOID: s.errs.append(f'end tag for void {tag}'); return
        if not s.stack or s.stack[-1][0]!=tag:
            s.errs.append(f'mismatched </{tag}> at {s.getpos()} (open: {s.stack[-1] if s.stack else None})')
            # try recover
            for i in range(len(s.stack)-1,-1,-1):
                if s.stack[i][0]==tag: del s.stack[i:]; break
        else: s.stack.pop()
bad=False
for f in sorted(glob.glob('canvas/project/*.dc.html')):
    src=open(f,encoding='utf-8').read()
    p=P(); p.feed(src); p.close()
    errs=list(p.errs)
    if p.stack: errs.append(f'unclosed: {p.stack}')
    # unquoted attributes: look for =\w outside quotes inside tags (rough)
    for m in re.finditer(r'<[a-zA-Z][^<>]*?\s[\w:-]+=(?!["\'])[^\s>]', src.split('<script type="text/x-dc"')[0]):
        errs.append('unquoted attr near: '+m.group(0)[-60:])
    body=src.split('<script type="text/x-dc"')[0]
    holes=HOLE.findall(body)
    for h in holes:
        if not OKHOLE.match(h): errs.append('bad hole: {{'+h+'}}')
    m=re.search(r"<script type=\"text/x-dc\" data-dc-script data-props='([^']*)'>(.*?)</script>", src, re.S)
    if not m: errs.append('no dc script block')
    else:
        try: props=json.loads(html.unescape(m.group(1)))
        except Exception as e: errs.append('data-props JSON: '+str(e)); props={}
        js='class DCLogic{}\n'+m.group(2)
        open('chk.js','w').write(js)
        r=subprocess.run(['node','--check','chk.js'],capture_output=True,text=True)
        if r.returncode: errs.append('JS: '+r.stderr[:300])
        for pat in ['innerHTML','appendChild','createElement','addEventListener','localStorage','fetch(','import ','export ','XMLHttpRequest']:
            if pat in m.group(2): errs.append('logic uses '+pat)
        # names used in holes vs renderVals keys (top-level only, rough)
        tops=sorted(set(re.match(r'\s*(\$?\w+)',h).group(1) for h in holes))
        print(os.path.basename(f), '| bytes', len(src.encode()), '| holes', len(holes), '| top names', tops, '| props', list(props.keys()))
    if src.count('<script src="./support.js"></script>')!=1: errs.append('support.js line')
    if re.search(r'[\U0001F300-\U0001FAFF☀-➿]', src): errs.append('emoji-like char present')
    for u in set(re.findall(r'(?:src|href)="(https?://[^"]+)"', src)):
        if not u.startswith('https://fonts.googleapis.com/css2?'): errs.append('external url '+u)
    if '<iframe' in src or '<object' in src or '<embed' in src: errs.append('embed element')
    if re.search(r'<a\b[^>]*>(?:(?!</a>).)*<button', src, re.S): errs.append('button inside a')
    if re.search(r'<(div|span)\b[^>]*\bonClick=', src): errs.append('onClick on div/span')
    scif=len(re.findall(r'<sc-if\b',src)); scifh=len(re.findall(r'<sc-if\b[^>]*hint-placeholder-val=',src))
    scfor=len(re.findall(r'<sc-for\b',src)); scforh=len(re.findall(r'<sc-for\b[^>]*hint-placeholder-count=',src))
    if scif!=scifh or scfor!=scforh: errs.append(f'hints missing: if {scifh}/{scif} for {scforh}/{scfor}')
    print('   ', 'OK' if not errs else errs); bad = bad or bool(errs)
for j in ['canvas/project/canvas.json']:
    d=json.load(open(j)); print(j, len(d['boards']), 'boards', len(d['notes']), 'notes')
    if sorted(d['boards'])!=sorted(d['order']): print('ORDER MISMATCH'); bad=True
    for k in sorted(glob.glob('canvas/project/*.dc.html')):
        if os.path.basename(k) not in d['boards']: print('NOT IN INDEX', k); bad=True
    for k in d['boards']:
        if not os.path.exists('canvas/project/'+k): print('MISSING FILE', k); bad=True
sys.exit(1 if bad else 0)
