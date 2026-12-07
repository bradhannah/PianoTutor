import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Generates the wireframe screens (canvas/project/*.dc.html) and local preview pages (preview/*.html).
// Run: node build.mjs
const BASE = dirname(fileURLToPath(import.meta.url));
const PROJ = BASE + '/canvas/project';
const PREV = BASE + '/preview';
mkdirSync(PROJ, { recursive: true });
mkdirSync(PREV, { recursive: true });

const r = (n) => Math.round(n * 100) / 100;
// Look: "concert poster". The score stays black ink on white paper; colour lives in everything around it.
const INK = '#17171C'; // notation only
const NAVY = '#141B4D', COBALT = '#2A3FE5', SUN = '#FFD043'; // dark fields and text, brand and actions, the one highlight
const GROUND = '#EEF0FA', TINT = '#E4E8FF', SUNTINT = '#FFEFB5', DIM = '#E4E7F5', LINE = '#D5D9EE';
const MUTED = '#545B7A', TEXT2 = '#343A5C', ACCENT = COBALT, ON_DARK = '#C3C9F5', ON_COBALT = '#E3E7FF';
const OK = '#0B7A41', BAD = '#C4281C', AMBER = '#A85800', KNOWN = '#6B7190', LOCKED = '#7078A0';
// Noto Music glyph metrics, in em, measured against the font's own staff glyph.
const EM = { sp: 0.24405, gRef: 0.2562, fRef: 0.6444, xmin: 0.05, braceW: 0.2112 };
const NM = "font-family: 'Noto Music'";
const UI = 'font-family: Inter, system-ui, sans-serif';
// Display face: a heavy didone, the letterform family of engraved time signatures and dynamics.
const DISPLAY = "font-family: 'Bodoni Moda', 'Bodoni 72', Didot, Georgia, serif";
const disp = (size, weight = 800) => `${DISPLAY}; font-size: ${size}px; font-weight: ${weight}; line-height: 1.1`;
// Figures: the same face held at a small optical size, so the hairlines of a 4 or a 7 stay solid at any size.
const figs = (size, weight = 900) => `${disp(size, weight)}; font-variation-settings: 'opsz' 6`;
const EYEBROW = 'font-size: 12px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase';

// fluid stretches the staff lines to the box width; scale draws at a fixed size and lets the whole drawing shrink with its box.
function grandStaff({ S, xBar, xEnd, yTop, gap = 6, width, height, label, fluid = false, padR = 0, scale = false }) {
  const fs = S / EM.sp;
  const t = [0, 1, 2, 3, 4].map((i) => yTop + i * S);
  const b = [0, 1, 2, 3, 4].map((i) => t[4] + gap * S + i * S);
  const lt = Math.max(1, r(S * 0.11));
  const H = b[4] - t[0];
  let s = '';
  for (const y of [...t, ...b]) s += `<rect x="${xBar}" y="${r(y - lt / 2)}" width="${fluid ? '100%' : r(xEnd - xBar)}" height="${lt}" fill="${INK}"></rect>`;
  s += `<rect x="${r(xBar - 0.8)}" y="${r(t[0] - lt / 2)}" width="1.6" height="${r(H + lt)}" fill="${INK}"></rect>`;
  const bx = xBar - 0.3 * S - EM.braceW * H * 0.6;
  s += `<text transform="translate(${r(bx)} ${r(b[4] + lt / 2)}) scale(0.6 1)" style="${NM}; font-size: ${r(H + lt)}px; fill: ${INK}">&#x1D114;</text>`;
  const cx = xBar + 0.7 * S - EM.xmin * fs;
  s += `<text x="${r(cx)}" y="${r(t[3] + EM.gRef * fs)}" style="${NM}; font-size: ${r(fs)}px; fill: ${INK}">&#x1D11E;</text>`;
  s += `<text x="${r(cx)}" y="${r(b[1] + EM.fRef * fs)}" style="${NM}; font-size: ${r(fs)}px; fill: ${INK}">&#x1D122;</text>`;
  const st = { S, t, b, lt, fs, xBar, xEnd };
  st.y = (d, bass) => (bass ? b[0] + ((-2 - d) * S) / 2 : t[4] - ((d - 2) * S) / 2);
  st.wrap = (inner) => fluid
    ? `<svg width="100%" height="${height}" role="img" aria-label="${label}" style="position: absolute; left: 0; top: 0; width: calc(100% - ${padR}px); height: ${height}px; display: block; overflow: hidden">${s}${inner || ''}</svg>`
    : scale
      ? `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}" style="display: block; width: 100%; height: auto">${s}${inner || ''}</svg>`
      : `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}" style="position: absolute; left: 0; top: 0; display: block">${s}${inner || ''}</svg>`;
  return st;
}

function note(st, { x, d, bass, color = INK, stem = true, hollow = false }) {
  const S = st.S, y = st.y(d, bass);
  let s = '';
  if (d === 0) s += `<rect x="${r(x - 1.1 * S)}" y="${r(y - st.lt * 0.65)}" width="${r(2.2 * S)}" height="${r(st.lt * 1.3)}" fill="${INK}"></rect>`;
  if (stem) {
    const up = bass ? d < -6 : d < 6, sw = Math.max(1.2, r(S * 0.12));
    s += up
      ? `<rect x="${r(x + 0.619 * S - sw)}" y="${r(y - 3.5 * S)}" width="${sw}" height="${r(3.33 * S)}" fill="${color}"></rect>`
      : `<rect x="${r(x - 0.619 * S)}" y="${r(y + 0.17 * S)}" width="${sw}" height="${r(3.33 * S)}" fill="${color}"></rect>`;
  }
  s += hollow
    ? `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(0.58 * S)}" ry="${r(0.41 * S)}" transform="rotate(-22 ${r(x)} ${r(y)})" fill="#FFFFFF" stroke="${color}" stroke-width="1.4"></ellipse>`
    : `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(0.64 * S)}" ry="${r(0.47 * S)}" transform="rotate(-22 ${r(x)} ${r(y)})" fill="${color}"></ellipse>`;
  return s;
}

const label = (x, y, text, { color = INK, size = 12, weight = 600, anchor = 'middle', halo = false } = {}) =>
  `<text x="${r(x)}" y="${r(y)}" style="${UI}; font-size: ${size}px; font-weight: ${weight}; fill: ${color}; text-anchor: ${anchor}${halo ? '; paint-order: stroke; stroke: #FFFFFF; stroke-width: 4px; stroke-linejoin: round' : ''}">${text}</text>`;

const icon = (paths, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" style="fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; display: block; flex-shrink: 0">${paths}</svg>`;
const I = {
  back: icon('<path d="M15 5l-7 7 7 7"></path>'),
  sliders: icon('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"></path><circle cx="16" cy="7" r="2.5"></circle><circle cx="8" cy="17" r="2.5"></circle>'),
  soundOn: icon('<path d="M4 10v4h3l5 4V6l-5 4H4z"></path><path d="M16 9a4 4 0 0 1 0 6"></path><path d="M18.5 6.5a8 8 0 0 1 0 11"></path>'),
  soundOff: icon('<path d="M4 10v4h3l5 4V6l-5 4H4z"></path><path d="M16 9.5l5 5M21 9.5l-5 5"></path>'),
  check: icon('<path d="M5 12.5l4.5 4.5L19 7.5"></path>', 16),
  lock: icon('<rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path>', 16),
  arrow: icon('<path d="M5 12h14M13 6l6 6-6 6"></path>', 16),
};

// A plain phone screen. field paints it as a colour field: true is the navy practice stage (the white score is then the brightest thing on it), or pass a colour.
const root = (inner, field = false) =>
  `<div style="width: 390px; height: 844px; box-sizing: border-box; background: ${field === true ? NAVY : field || GROUND}; color: ${field ? '#FFFFFF' : NAVY}; ${UI}; display: flex; flex-direction: column; padding: 12px 16px 20px; gap: 12px">\n${inner}\n</div>`;
// A phone screen that opens on a full-width colour band. mark is an optional decoration painted under the band's content.
const banded = (band, rest, { bg = COBALT, color = '#FFFFFF', mark = '' } = {}) =>
  `<div style="width: 390px; height: 844px; box-sizing: border-box; background: ${GROUND}; color: ${NAVY}; ${UI}; display: flex; flex-direction: column">
<div style="position: relative; overflow: hidden; flex-shrink: 0; background: ${bg}; color: ${color}; border-radius: 0 0 24px 24px; padding: 12px 16px 18px">${mark}
<div style="position: relative; display: flex; flex-direction: column; gap: 8px">
${band}
</div>
</div>
<div style="flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 12px; padding: 14px 16px 20px">
${rest}
</div>
</div>`;
const card = (inner, extra = '') => `<div style="background: #FFFFFF; border: 1px solid ${LINE}; border-radius: 14px; ${extra}">${inner}</div>`;
const BTN = 'height: 48px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; border-radius: 12px; font-size: 16px; font-weight: 700';
const primary = (href, text) => `<a href="${href}" style="${BTN}; background: ${COBALT}; color: #FFFFFF">${text}</a>`;
const sunny = (href, text, extra = '') => `<a href="${href}" style="${BTN}; background: ${SUN}; color: ${NAVY}${extra ? '; ' + extra : ''}">${text}</a>`;
const secondary = (href, text) => `<a href="${href}" style="${BTN}; background: #FFFFFF; color: ${COBALT}; border: 1.5px solid ${COBALT}">${text}</a>`;
// Square icon buttons: on paper, or on a colour field (cobalt band or navy stage).
const ICON_BOX = 'width: 44px; height: 44px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; border-radius: 12px; padding: 0';
const ON_PAPER = `color: ${NAVY}; background: #FFFFFF; border: 1px solid ${LINE}`;
const ON_FIELD = 'color: #FFFFFF; background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.6)';
const iconLink = (href, aria, ic, field = false) => `<a href="${href}" aria-label="${aria}" style="${ICON_BOX}; ${field ? ON_FIELD : ON_PAPER}">${ic}</a>`;
const nav = (cur) => {
  const item = (href, text, on) => `<a href="${href}"${on ? ' aria-current="page"' : ''} style="height: 44px; display: flex; align-items: center; justify-content: center; border-radius: 10px; font-size: 15px; font-weight: 600; ${on ? `background: ${NAVY}; color: #FFFFFF` : `color: ${NAVY}`}">${text}</a>`;
  return `<nav aria-label="Sections" style="margin-top: auto; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; background: #FFFFFF; border: 1px solid ${LINE}; border-radius: 14px">${item('Home.dc.html', 'Lessons', cur === 'home')}${item('Tunes.dc.html', 'Tunes', cur === 'tunes')}${item('Progress.dc.html', 'Progress', cur === 'progress')}</nav>`;
};
// Small noteheads used as counters: filled for done, hollow for still to do.
const pips = (done, total, on, off) => `<span aria-hidden="true" style="display: flex; gap: 4px">${Array.from({ length: total }, (_, i) => `<span style="width: 12px; height: 9px; box-sizing: border-box; border-radius: 50%; transform: rotate(-22deg); ${i < done ? `background: ${on}` : `border: 1.5px solid ${off}`}"></span>`).join('')}</span>`;

const STATIC_LOGIC = 'class Component extends DCLogic {\nrenderVals() {\nreturn {};\n}\n}';
// A small additive piano-like voice at true pitch. hold (seconds) shortens the ring for notes played back in rhythm.
const TONE = String.raw`
ac() {
if (!this.audio) {
const A = window.AudioContext || window.webkitAudioContext;
if (!A) return null;
try { this.audio = new A(); } catch (e) { return null; }
}
if (this.audio.state === 'suspended') this.audio.resume();
return this.audio;
}
tone(midi, hold) {
const ctx = this.ac();
if (!ctx) return;
const f = 440 * Math.pow(2, (midi - 69) / 12), t = ctx.currentTime;
const tail = hold ? Math.max(0.9, hold * 1.6) : 1.8;
const out = ctx.createGain();
out.gain.setValueAtTime(0.0001, t);
out.gain.exponentialRampToValueAtTime(0.42, t + 0.008);
out.gain.exponentialRampToValueAtTime(0.12, t + Math.min(0.35, tail * 0.4));
out.gain.exponentialRampToValueAtTime(0.0001, t + tail);
const lp = ctx.createBiquadFilter();
lp.type = 'lowpass';
lp.frequency.setValueAtTime(Math.min(9000, f * 9), t);
lp.frequency.exponentialRampToValueAtTime(Math.max(700, f * 2.2), t + Math.min(0.8, tail * 0.6));
[[1, 1], [2, 0.5], [3, 0.24], [4, 0.13], [5, 0.07], [6, 0.04]].forEach((h) => {
const o = ctx.createOscillator(), g = ctx.createGain();
o.type = 'sine';
o.frequency.value = f * h[0] * (1 + 0.0004 * h[0] * h[0]);
g.gain.value = h[1];
o.connect(g);
g.connect(lp);
o.start(t);
o.stop(t + tail + 0.1);
});
lp.connect(out);
out.connect(ctx.destination);
}`;
const THUD = String.raw`
thud() {
const ctx = this.ac();
if (!ctx) return;
const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
o.type = 'triangle';
o.frequency.setValueAtTime(110, t);
o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
g.gain.setValueAtTime(0.25, t);
g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
o.connect(g);
g.connect(ctx.destination);
o.start(t);
o.stop(t + 0.18);
}`;

function page({ title, body, props = {}, logic = STATIC_LOGIC, preview = { width: 390, height: 844 } }) {
  const dp = JSON.stringify({ ...props, $preview: preview }).replace(/&/g, '&amp;').replace(/'/g, '&#39;');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,400..900&amp;family=Inter:wght@400;500;600;700&amp;family=Noto+Music&amp;display=swap" rel="stylesheet">
<style>
body{margin:0}
a{color:${NAVY};text-decoration:none}
button{font-family:inherit}
a,button{transition:filter .12s}a:hover,button:hover{filter:brightness(.95)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='${dp}'>
${logic}
</script>
</body>
</html>
`;
}

// ---------- lessons and tunes: sample data shared by the screens ----------
// Each lesson: name, the pair it adds, and how many tunes it unlocks.
const LESSONS = [
  ['Home row', 'C, G and F', 0], ['Beside middle C', 'D and B', 0], ['Inner lines', 'E and A', 2], ['Inside the clefs', 'F and G', 4], ['Outside the clefs', 'A and E', 0],
  ['Middle lines', 'B and D', 0], ['The two Cs', 'C and C', 0], ['Past the Cs', 'D and B', 0], ['Outer spaces', 'E and A', 0], ['Outer lines', 'F and G', 0],
];
const TODAY = 4;
// How fast each unlocked note is read, keyed by its staff offset from middle C.
const STATE = { 0: OK, 1: OK, '-1': OK, 2: OK, '-2': AMBER, 3: AMBER, '-3': BAD, 4: OK, '-4': OK };
const TUNE_OPTIONS = ['Tune 1 (played before)', 'Tune 2 (new)', 'Tune 3 (new)', 'Tune 4 (new)', 'Lesson 3 tune', 'Warm-up drill', 'Trouble notes drill'];
const TUNE_PROP = { tune: { editor: 'enum', options: TUNE_OPTIONS, default: 'Tune 2 (new)' } };
const TUNES_3 = [
  { kind: 'played', title: 'Mary Had a Little Lamb', sub: 'Lowell Mason, 1830s', right: 'Best 44' },
  { kind: 'played', title: 'Hot Cross Buns', sub: 'English street cry, 18th century', right: 'Best 48' },
];
const TUNES_4 = [
  { kind: 'played', title: 'Twinkle, Twinkle, Little Star', sub: 'French melody, 1761', right: 'Best 38' },
  { kind: 'next', title: 'Tune 2', sub: '28 notes · both clefs' },
  { kind: 'new', title: 'Tune 3', sub: '53 notes · both clefs', right: 'New' },
  { kind: 'new', title: 'Tune 4', sub: '44 notes · both clefs', right: 'New' },
];

const lessonCell = ([name, pair, tunes], i) => {
  const no = i + 1, today = no === TODAY, done = no < TODAY, open = today || done;
  // Today is the one sunflower tile on the page. Done lessons are paper, locked ones sink into the ground.
  const tone = today ? `background: ${SUN}` : done ? `background: #FFFFFF; border: 1px solid ${LINE}` : `background: ${DIM}`;
  const badge = today ? `background: ${NAVY}; color: #FFFFFF` : done ? `background: ${TINT}; color: ${COBALT}` : `border: 1px solid #A9B0CF; color: ${TEXT2}`;
  const ic = done ? `<span style="color: ${OK}; display: flex">${I.check}</span>` : today ? `<span style="color: ${NAVY}; display: flex">${I.arrow}</span>` : `<span style="color: ${LOCKED}; display: flex">${I.lock}</span>`;
  const status = done ? 'Done' : today ? 'Today' : 'Locked';
  // Locked lessons keep their notes to themselves: the pair is named only once the lesson is open.
  const sub = open ? `<span style="display: block; font-size: 12px; color: ${today ? TEXT2 : MUTED}; white-space: nowrap">${pair}${tunes ? ` · ${tunes} tunes` : ''}</span>` : '';
  return `<li aria-label="Lesson ${no}: ${name}. ${status}." style="height: 62px; box-sizing: border-box; display: flex; align-items: center; gap: 8px; padding: 0 8px; border-radius: 12px; ${tone}">
<span style="width: 24px; height: 24px; box-sizing: border-box; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 50%; ${DISPLAY}; font-size: 14px; font-weight: 800; ${badge}">${no}</span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 13px; font-weight: 600; color: ${open ? NAVY : TEXT2}; white-space: nowrap">${name}</span>${sub}</span>
${ic}
</li>`;
};

const tuneRow = (href, minH = 56) => ({ kind, title, sub, right = '' }) => {
  const box = `min-height: ${minH}px; box-sizing: border-box; display: flex; align-items: center; gap: 10px; padding: 0 12px; border-radius: 12px`;
  const text = `<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600; color: ${kind === 'locked' ? TEXT2 : NAVY}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${title}</span><span style="display: block; font-size: 12px; color: ${kind === 'next' ? TEXT2 : MUTED}">${sub}</span></span>`;
  // The tune to play next is the sunflower row, the same signal as today's lesson tile.
  if (kind === 'next') return `<li><a href="${href}" style="${box}; background: ${SUN}; color: ${NAVY}"><span style="display: flex">${I.arrow}</span>${text}<span style="font-size: 13px; font-weight: 700">Play</span></a></li>`;
  if (kind === 'locked') return `<li style="${box}; background: ${DIM}"><span style="color: ${LOCKED}; display: flex">${I.lock}</span>${text}</li>`;
  const ic = kind === 'played' ? `<span style="color: ${OK}; display: flex">${I.check}</span>` : `<span style="color: ${COBALT}; display: flex">${icon('<circle cx="12" cy="12" r="6"></circle>', 16)}</span>`;
  const tail = kind === 'new' ? `<span style="padding: 3px 9px; border-radius: 999px; background: ${TINT}; color: ${COBALT}; font-size: 12px; font-weight: 700">${right}</span>` : `<span style="font-size: 12px; color: ${TEXT2}; white-space: nowrap">${right}</span>`;
  return `<li style="${box}; background: #FFFFFF; border: 1px solid ${LINE}">${ic}${text}${tail}</li>`;
};
const tuneList = (rows, href, minH) => `<ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px">${rows.map(tuneRow(href, minH)).join('\n')}</ul>`;

const mirrorChart = () => {
  const st = grandStaff({ S: 10, xBar: 28, xEnd: 350, yTop: 46, width: 358, height: 226, label: 'Grand staff chart of all 21 notes in mirror pairs, coloured by how fast each one is answered' });
  let inner = '';
  for (let i = 0; i <= 10; i++) {
    const x = 96 + i * 24.6;
    for (const bass of [false, true]) {
      const d = bass ? -i : i, col = STATE[d];
      inner += note(st, { x, d, bass, color: col || LOCKED, stem: false, hollow: !col });
      inner += label(x, bass ? 212 : 24, 'CDEFGAB'.charAt(((d % 7) + 7) % 7), { color: col || MUTED, size: 12, weight: col ? 700 : 500 });
    }
  }
  return st.wrap(inner);
};
const legendKey = (style, text) => `<span style="display: flex; align-items: center; gap: 6px"><span style="width: 12px; height: 9px; box-sizing: border-box; border-radius: 50%; transform: rotate(-22deg); ${style}"></span>${text}</span>`;
const LEGEND = `${legendKey(`background: ${OK}`, 'Instant, under 1 s')}${legendKey(`background: ${AMBER}`, 'Getting there')}${legendKey(`background: ${BAD}`, 'Still counting')}${legendKey(`border: 1.4px solid ${LOCKED}`, 'Locked')}`;
const weekBars = () => {
  const vals = [22, 26, 25, 31, 34, 36, 38], days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  // Earlier days in a lighter cobalt, today in full cobalt with its number in bold.
  return vals.map((v, i) => `<div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px"><span style="height: 16px; line-height: 16px; font-size: 12px; font-variant-numeric: tabular-nums; font-weight: ${i === 6 ? 700 : 400}; color: ${i === 6 ? NAVY : TEXT2}">${v}</span><div style="width: 100%; height: ${Math.round((v / 60) * 96)}px; background: ${i === 6 ? COBALT : '#7C8BF0'}; border-radius: 4px 4px 0 0"></div><span style="height: 16px; line-height: 16px; font-size: 12px; font-weight: ${i === 6 ? 700 : 400}; color: ${i === 6 ? NAVY : MUTED}">${days[i]}</span></div>`).join('');
};
// The practice screens are the only ones with a sound toggle, and both sit on the navy stage.
const SOUND_BUTTON = `<button aria-label="{{ soundLabel }}" onClick="{{ toggleSound }}" style="${ICON_BOX}; ${ON_FIELD}; cursor: pointer">
<sc-if value="{{ soundOn }}" hint-placeholder-val="{{ true }}">${I.soundOn}</sc-if>
<sc-if value="{{ soundOff }}" hint-placeholder-val="{{ false }}">${I.soundOff}</sc-if>
</button>`;

// ---------- the typing line: one line of a tune on the grand staff ----------
// Everything that moves is a positioned element driven by renderVals: cursor, time signature, bar lines, notes, typed letters.
function typingLayer({ st, AL, H, rowTop, cursorW, cursorTop, boxW, boxH, boxFont, count, tsX }) {
  const S = st.S;
  const sw = r(Math.max(1.2, S * 0.12)), lh = r(st.lt * 1.3);
  const barTop = r(st.t[0] - st.lt / 2), barH = r(st.b[4] - st.t[0] + st.lt);
  const thin = r(Math.max(1, S * 0.1)), thick = r(S * 0.36), gapw = r(S * 0.3);
  // Bodoni Moda figures are 0.75 em tall: each 4 fills two staff spaces, as engraved. The small optical size keeps the hairlines sturdy.
  const tfs = r((1.96 * S) / 0.75);
  const dig = (line) => `<text x="${r(tsX)}" y="${r(line - 0.02 * S)}" style="${DISPLAY}; font-size: ${tfs}px; font-weight: 900; font-variation-settings: 'opsz' 6; fill: ${INK}; text-anchor: middle">4</text>`;
  // The cursor is a sunflower highlighter stroke behind the note to read. It slides from note to note.
  return `<sc-if value="{{ running }}" hint-placeholder-val="{{ true }}">
<div style="position: absolute; left: {{ cursorLeft }}; top: ${cursorTop}px; width: ${cursorW}px; height: ${r(rowTop + boxH + 6 - cursorTop)}px; box-sizing: border-box; border-radius: 10px; background: ${SUNTINT}; border: 2px solid ${SUN}; transition: left 140ms ease-out"></div>
</sc-if>
${st.wrap('')}
<sc-if value="{{ firstLine }}" hint-placeholder-val="{{ true }}">
<svg width="${AL}" height="${H}" role="img" aria-label="Time signature: four beats in a bar" style="position: absolute; left: 0; top: 0; display: block">${dig(st.t[2])}${dig(st.t[4])}${dig(st.b[2])}${dig(st.b[4])}</svg>
</sc-if>
<sc-for list="{{ bars }}" as="b" hint-placeholder-count="2">
<div style="position: absolute; left: {{ b.left }}; top: ${barTop}px; width: 0; height: 0">
<sc-if value="{{ b.plain }}" hint-placeholder-val="{{ true }}">
<div style="position: absolute; left: ${-thin}px; top: 0; width: ${thin}px; height: ${barH}px; background: ${INK}"></div>
</sc-if>
<sc-if value="{{ b.fin }}" hint-placeholder-val="{{ false }}">
<div style="position: absolute; left: ${r(-(thick + gapw + thin))}px; top: 0; width: ${thin}px; height: ${barH}px; background: ${INK}"></div>
<div style="position: absolute; left: ${-thick}px; top: 0; width: ${thick}px; height: ${barH}px; background: ${INK}"></div>
</sc-if>
</div>
</sc-for>
<sc-for list="{{ notes }}" as="n" hint-placeholder-count="${count}">
<div style="position: absolute; left: {{ n.x }}; top: 0; width: 0; height: 0">
<sc-if value="{{ n.ledger }}" hint-placeholder-val="{{ false }}">
<div style="position: absolute; left: {{ n.ledgerLeft }}px; top: {{ n.ledgerTop }}px; width: {{ n.ledgerW }}px; height: ${lh}px; background: ${INK}"></div>
</sc-if>
<div style="position: absolute; left: {{ n.stemLeft }}px; top: {{ n.stemTop }}px; width: ${sw}px; height: {{ n.stemH }}px; background: {{ n.color }}; transition: background-color 120ms"></div>
<div style="position: absolute; left: {{ n.headLeft }}px; top: {{ n.headTop }}px; width: {{ n.headW }}px; height: ${r(0.94 * S)}px; box-sizing: border-box; border-radius: 50%; transform: {{ n.headRot }}; background: {{ n.headBg }}; border-style: solid; border-color: {{ n.color }}; border-width: {{ n.headBw }}; transition: background-color 120ms, border-color 120ms"></div>
<div style="position: absolute; left: ${-boxW / 2}px; top: ${rowTop}px; width: ${boxW}px; height: ${boxH}px; box-sizing: border-box; line-height: ${boxH - 3}px; text-align: center; font-size: ${boxFont}px; font-weight: 700; border-radius: 6px; border: {{ n.box }}; background: {{ n.boxBg }}; color: {{ n.color }}">{{ n.shown }}</div>
</div>
</sc-for>`;
}

// The game itself, shared by the phone and wide practice screens. Tunes are written as staff offsets from middle C;
// a trailing h is a half note, w a whole note, anything else a quarter. Every tune is in four-four.
// fixed pins the board to one tune; preset freezes it at a moment ('miss' or 'reveal') for the canvas.
function practiceLogic({ wide, S, st, AL, AR = 0, AREA = 0, cursorHalf, start, fixed = -1, preset = '' }) {
  const sw = r(Math.max(1.2, S * 0.12)), lh = r(st.lt * 1.3);
  const atFn = wide
    ? `const at = (f, back) => 'calc(${AL}px + (100% - ${AL + AR}px) * ' + f.toFixed(4) + (back ? ' - ' + back + 'px' : '') + ')';`
    : `const at = (f, back) => (Math.round((${AL} + ${AREA} * f - back) * 100) / 100) + 'px';`;
  const sizing = wide ? String.raw`
cap() { return this.fit(); }
fit() {
const w = this.boxW || 0;
if (!w) return 12;
return Math.max(4, Math.min(12, Math.floor((w - ${AL + AR}) / 64)));
}
setBox(el) {
if (el === this.box) return;
this.box = el || null;
if (this.ro) { this.ro.disconnect(); this.ro = null; }
if (!el || typeof el.clientWidth !== 'number') return;
if (typeof ResizeObserver !== 'undefined') {
this.ro = new ResizeObserver(() => this.measure());
this.ro.observe(el);
} else {
this.tm = setTimeout(() => this.measure(), 0);
}
}
measure() {
const el = this.box, g = this.g;
if (!el) return;
const w = el.clientWidth;
if (!w || w === this.boxW) return;
this.boxW = w;
if (g && g.staged && this.fit() !== g.n) {
this.stage(g, g.staged);
this.forceUpdate();
} else if (g && this.fit() !== g.n && g.idx === 0 && !g.wait && !g.over) {
g.line = this.takeLine(g);
this.forceUpdate();
}
}
onKey(e) {
if (!e || e.metaKey || e.ctrlKey || e.altKey) return;
const k = String(e.key || '').toUpperCase();
if (k.length === 1 && 'ABCDEFG'.indexOf(k) >= 0) {
e.preventDefault();
if (!e.repeat) this.press(k);
} else if (k === 'ENTER' && this.g && this.g.over && e.target && e.target.tagName === 'INPUT') {
e.preventDefault();
this.restart();
}
}` : String.raw`
cap() { return 8; }`;
  return String.raw`class Component extends DCLogic {
tunes() {
if (!this.T) {
const P1 = '0 0 0 1 0 0 -3h -2 -3 -2 -1 0h 0h', P3 = '4 3 2 1 2 1 0h -2 -3 -2 -1 0h 0h', P4 = '-3 -3 -2 -1 0 0 1h 4 3 2 1 0h 3h 0w';
const A = '0 0 0 1 2h 1h 0 2 1 1 0w', B = '1 1 1 1 -2h -2h 1 0 -1 -2 -3w';
this.T = [
{ title: 'Twinkle, Twinkle, Little Star', by: 'French melody, 1761', small: 'Lesson 4 · tune 1 of 4', hidden: false, beat: 400, src: '-3 -3 1 1 2 2 1h 0 0 -1 -1 -2 -2 -3h 1 1 0 0 -1 -1 -2h 1 1 0 0 -1 -1 -2h -3 -3 1 1 2 2 1h 0 0 -1 -1 -2 -2 -3h' },
{ title: 'Yankee Doodle', by: 'traditional, 18th century', small: 'Lesson 4 · tune 2 of 4', hidden: true, beat: 300, src: '0 0 1 2 0 2 1 -3 0 0 1 2 0h -1h 0 0 1 2 3 2 1 0 -1 -3 -2 -1 0h 0h' },
{ title: 'Good King Wenceslas', by: 'carol melody, 13th century', small: 'Lesson 4 · tune 3 of 4', hidden: true, beat: 380, src: [P1, P1, P3, P4].join(' ') },
{ title: 'Au clair de la lune', by: 'French folk song, 18th century', small: 'Lesson 4 · tune 4 of 4', hidden: true, beat: 400, src: [A, A, B, A].join(' ') },
{ title: 'Mary Had a Little Lamb', by: 'Lowell Mason, 1830s', small: 'Lesson 3 · tune 1 of 2', hidden: false, beat: 400, src: '2 1 0 1 2 2 2h 1 1 1h 2 4 4h 2 1 0 1 2 2 2 2 1 1 2 1 0w' },
{ title: 'Warm-up drill', by: '', small: 'Lesson 4 · warm-up', hidden: false, beat: 400, drill: [3, -3, 3, -3, 2, 4, -2, -4, 1, -1, 0] },
{ title: 'Trouble notes drill', by: '', small: 'Bars from tunes you have played', hidden: false, beat: 400, frag: true, src: '-2 -3 -2 -1 3 2 1 0 -1 -3 -2 -1 4 3 2 1 -3 -3 -2 -1 0 2 1 -3 -2 -2 -3h 0h 3h' },
];
}
return this.T;
}
pick() {
${fixed >= 0 ? `return ${fixed};` : `const i = ${JSON.stringify(TUNE_OPTIONS)}.indexOf(String(this.props.tune));
return i >= 0 ? i : 1;`}
}
letter(d) { return 'CDEFGAB'.charAt(((d % 7) + 7) % 7); }
midi(d) { return 60 + 12 * Math.floor(d / 7) + [0, 2, 4, 5, 7, 9, 11][((d % 7) + 7) % 7]; }
place(n) {
if (n.d === 0) return 'middle C';
const a = Math.abs(n.d), up = n.d > 0, who = (up ? 'treble ' : 'bass ') + this.letter(n.d);
if (a === 1) return who + (up ? ', just below the staff' : ', just above the staff');
if (a % 2 === 0) return who + ', line ' + (up ? a / 2 : 6 - a / 2);
return who + ', space ' + (up ? (a - 1) / 2 : 5 - (a - 1) / 2);
}
build(i) {
const t = this.tunes()[i], out = [];
if (t.drill) {
let prev = null;
for (let k = 0; k < 12; k++) {
let d;
do { d = t.drill[Math.floor(Math.random() * t.drill.length)]; } while (d === prev);
prev = d;
out.push({ d: d, len: 1, bass: d < 0 || (d === 0 && Math.random() < 0.5), end: k % 4 === 3, fin: k === 11, res: '' });
}
return out;
}
let beats = 0;
t.src.split(' ').forEach((tok) => {
const tag = tok.charAt(tok.length - 1), len = tag === 'h' ? 2 : tag === 'w' ? 4 : 1;
beats += len;
out.push({ d: parseInt(tok, 10), len: len, bass: false, end: beats % 4 === 0, fin: false, res: '' });
});
out[out.length - 1].fin = true;
out.forEach((n, k) => {
if (n.d !== 0) { n.bass = n.d < 0; return; }
let j = k - 1;
while (j >= 0 && out[j].d === 0) j -= 1;
if (j < 0) { j = k + 1; while (j < out.length && out[j].d === 0) j += 1; }
n.bass = j >= 0 && j < out.length ? out[j].d < 0 : false;
});
return out;
}
takeLine(g) {
const a = g.notes, cap = this.cap(), line = [];
let i = g.pos;
while (i < a.length) {
let j = i;
while (j < a.length - 1 && !a[j].end) j += 1;
if (line.length && line.length + (j - i + 1) > cap) break;
for (let k = i; k <= j; k++) line.push(a[k]);
i = j + 1;
}
g.n = cap;
return line;
}
game() {
const i = this.pick();
if (!this.g || this.g.i !== i) {
clearTimeout(this.tp);
const t = this.tunes()[i];
const g = { i: i, t: t, notes: this.build(i), pos: 0, idx: 0, done: 0, right: 0, t0: 0, tLast: 0, over: false, wait: false, playing: false, play: -1, flashKey: '', flashOk: false, n: 0, keep: 0, streak: 0, best: 0, slipLine: false, msg: '${start}' + (t.hidden ? ' The name appears when you finish.' : '') };
g.line = this.takeLine(g);
this.g = g;${preset ? `
if (!this.staged) { this.staged = true; this.stage(g, '${preset}'); }` : ''}
}
return this.g;
}
endMsg(g) {
const mins = (g.tLast - g.t0) / 60000, total = g.notes.length;
const score = g.right + ' of ' + total + ' right' + (mins > 0 ? ', ' + Math.round((total - 1) / mins) + ' a minute.' : '.');
return g.t.drill || g.t.frag ? 'Drill complete: ' + score : 'That was ' + g.t.title + ' (' + g.t.by + '). ' + score;
}
press(k) {
const g = this.game();
if (g.over || g.wait) return;
g.staged = '';
const now = Date.now(), n = g.line[g.idx], ok = this.letter(n.d) === k;
if (g.done === 0) g.t0 = now;
g.tLast = now;
g.done += 1;
if (ok) { g.right += 1; g.streak += 1; if (g.streak > g.best) g.best = g.streak; }
else { g.streak = 0; g.slipLine = true; }
n.res = ok ? 'ok' : 'bad';
g.flashKey = k;
g.flashOk = ok;
if (ok) { g.keep -= 1; if (g.keep <= 0) g.msg = ''; }
else { g.msg = 'That one was ' + this.place(n) + '.' + this.why(n, k); g.keep = 4; }
if (!this.muted) {
if (ok) this.tone(this.midi(n.d));
else this.thud();
}
g.idx += 1;
clearTimeout(this.tf);
this.tf = setTimeout(() => { if (this.g === g) { g.flashKey = ''; this.forceUpdate(); } }, 170);
if (g.idx >= g.line.length) {
if (g.pos + g.line.length >= g.notes.length) {
g.over = true;
g.msg = this.endMsg(g);
} else {
if (!g.slipLine && g.line.length >= 4) { g.msg = 'Clean line.'; g.keep = 2; }
g.slipLine = false;
g.wait = true;
this.tl = setTimeout(() => {
if (this.g !== g) return;
g.wait = false;
g.pos += g.line.length;
g.line = this.takeLine(g);
g.idx = 0;
this.forceUpdate();
}, 400);
}
}
this.forceUpdate();
}
why(n, k) {
if (n.d !== 0 && k === this.letter(n.bass ? n.d - 2 : n.d + 2)) return ' On the ' + (n.bass ? 'treble' : 'bass') + ' staff that position is ' + k + '.';
if (k === this.letter(n.d + 1) || k === this.letter(n.d - 1)) return ' You were one step off.';
return '';
}
stage(g, kind) {
const a = g.notes, now = Date.now(), miss = kind === 'miss', stop = miss ? 24 : a.length, slip = miss ? 23 : 7;
for (let k = 0; k < stop; k++) a[k].res = k === slip ? 'bad' : 'ok';
g.done = stop;
g.right = stop - 1;
g.tLast = now;
g.t0 = now - (stop - 1) * 1364;
g.staged = kind;
g.pos = 0;
for (;;) {
g.line = this.takeLine(g);
if (g.pos + g.line.length >= stop) break;
g.pos += g.line.length;
}
g.best = miss ? 23 : 20;
if (miss) {
g.idx = stop - g.pos;
g.flashKey = 'E';
g.flashOk = false;
g.msg = 'That one was ' + this.place(a[slip]) + '.' + this.why(a[slip], 'E');
g.keep = 4;
} else {
g.idx = g.line.length;
g.streak = 20;
g.over = true;
g.msg = this.endMsg(g);
}
}
hear() {
const g = this.g;
if (!g || !g.over) return;
g.staged = '';
if (g.playing) { this.stopPlay(); this.forceUpdate(); return; }
g.playing = true;
this.step(g, 0);
}
step(g, k) {
if (this.g !== g || !g.playing) return;
if (k >= g.notes.length) { g.playing = false; g.play = -1; this.forceUpdate(); return; }
if (k < g.pos || k >= g.pos + g.line.length) { g.pos = k; g.line = this.takeLine(g); }
const n = g.notes[k];
g.play = k;
this.tone(this.midi(n.d), (n.len * g.t.beat) / 1000);
this.forceUpdate();
this.tp = setTimeout(() => this.step(g, k + 1), n.len * g.t.beat);
}
stopPlay() {
clearTimeout(this.tp);
if (this.g) { this.g.playing = false; this.g.play = -1; }
}
restart() {
this.stopPlay();
clearTimeout(this.tl);
this.g = null;
this.forceUpdate();
}
${sizing}
${TONE}
${THUD}
componentWillUnmount() {
clearTimeout(this.tf);
clearTimeout(this.tl);
clearTimeout(this.tp);
clearTimeout(this.tm);
if (this.ro) this.ro.disconnect();
if (this.audio) { try { this.audio.close(); } catch (e) {} }
}
renderVals() {
const g = this.game();${wide ? `
if (!this.refBox) this.refBox = (el) => this.setBox(el);
if (!this.keyDown) this.keyDown = (e) => this.onKey(e);` : ''}
const S = ${S}, E4 = ${st.t[4]}, A3 = ${st.b[0]}, N = g.line.length || 1;
${atFn}
const notes = g.line.map((n, i) => {
const y = n.bass ? A3 + ((-2 - n.d) * S) / 2 : E4 - ((n.d - 2) * S) / 2;
const up = n.bass ? n.d < -6 : n.d < 6;
const color = n.res === 'ok' ? '${OK}' : n.res === 'bad' ? '${BAD}' : '${INK}';
const whole = n.len === 4, open = n.len >= 2;
return {
x: at((i + 0.5) / N, 0),
ledger: n.d === 0,
ledgerTop: y - ${r(lh / 2)},
ledgerLeft: whole ? ${r(-1.2 * S)} : ${r(-1.0 * S)},
ledgerW: whole ? ${r(2.4 * S)} : ${r(2.0 * S)},
stemLeft: up ? ${r(0.619 * S - sw)} : ${r(-0.619 * S)},
stemTop: up ? y - ${r(3.5 * S)} : y + ${r(0.17 * S)},
stemH: whole ? 0 : ${r(3.33 * S)},
headLeft: whole ? ${r(-0.8 * S)} : ${r(-0.64 * S)},
headW: whole ? ${r(1.6 * S)} : ${r(1.28 * S)},
headTop: y - ${r(0.47 * S)},
headRot: whole ? 'none' : 'rotate(-22deg)',
headBg: open ? 'transparent' : color,
headBw: whole ? '${r(0.14 * S)}px ${r(0.36 * S)}px' : open ? '${r(0.2 * S)}px ${r(0.13 * S)}px' : '0',
color: color,
shown: n.res ? this.letter(n.d) : '',
box: n.res === 'bad' ? '1.5px solid ${BAD}' : '1.5px solid transparent',
boxBg: n.res === 'bad' ? '#FDECEA' : 'transparent',
};
});
const bars = [];
g.line.forEach((n, i) => { if (n.end) bars.push({ left: at((i + 1) / N, 0), plain: !n.fin, fin: n.fin }); });
const keys = 'CDEFGAB'.split('').map((letter) => ({
letter: letter,
aria: 'Note ' + letter,
bg: g.flashKey === letter ? (g.flashOk ? '#A9E5C1' : '#F9BDB6') : '#FFFFFF',
press: (e) => {
if (e && e.currentTarget && e.currentTarget.focus) e.currentTarget.focus();
this.press(letter);
},
}));
const cur = g.playing ? g.play - g.pos : Math.min(g.idx, g.line.length - 1);
const mins = (g.tLast - g.t0) / 60000;
const hot = g.streak >= 10, reveal = g.over && !!g.t.hidden;
return {
headSmall: g.t.small,
headBig: g.t.hidden && !g.over ? 'Mystery tune' : ${wide ? 'g.t.title' : "(g.t.hidden ? 'Tune complete' : g.t.title)"},
headColor: reveal ? '${SUN}' : '#FFFFFF',
soundOn: !this.muted,
soundOff: !!this.muted,
soundLabel: this.muted ? 'Turn note sound on' : 'Turn note sound off',
toggleSound: () => { this.muted = !this.muted; this.forceUpdate(); },
npm: g.done > 1 && mins > 0 ? String(Math.round((g.done - 1) / mins)) : '–',
acc: g.done ? Math.round((100 * g.right) / g.done) + '%' : '–',
progress: g.done + ' / ' + g.notes.length,
barW: Math.round((100 * g.done) / g.notes.length) + '%',
streak: String(g.streak),
runBg: hot ? '${SUN}' : 'rgba(255, 255, 255, 0.08)',
runEdge: hot ? '${SUN}' : 'rgba(255, 255, 255, 0.18)',
runLabel: hot ? '${NAVY}' : '${ON_DARK}',
runFg: hot ? '${NAVY}' : '${SUN}',
reveal: reveal,
plain: !reveal,
revealTitle: g.t.title,
revealLine: g.right + ' of ' + g.notes.length + ' right · ' + (mins > 0 ? Math.round((g.notes.length - 1) / mins) : 0) + ' a minute · longest run ' + g.best,
running: g.playing || (!g.over && !g.wait),
cursorLeft: at((Math.max(0, cur) + 0.5) / N, ${cursorHalf}),
firstLine: g.pos === 0,
bars: bars,
notes: notes,
msg: g.msg,
over: g.over,
canHear: g.over && !g.t.drill && !g.t.frag,
hearLabel: g.playing ? 'Stop' : 'Hear it back',
hear: () => this.hear(),
restart: () => this.restart(),
keys: keys,${wide ? `
setBox: this.refBox,
onKey: this.keyDown,` : ''}
};
}
}`;
}

// Pieces of the navy practice stage, shared by the phone and wide screens.
const BLACK_KEY = '#090C26';
const STAGE_BTN = 'height: 44px; box-sizing: border-box; border-radius: 12px; font-size: 14px; font-weight: 700';
const GHOST = 'background: transparent; color: #FFFFFF; border: 1.5px solid rgba(255, 255, 255, 0.65); cursor: pointer';
// A scoreboard cell: quiet label, sunflower figure in the display face.
const stageStat = (name, hole, size, extra) => `<div style="box-sizing: border-box; border-radius: 12px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.18); ${extra}"><div style="font-size: 12px; color: ${ON_DARK}">${name}</div><div style="${figs(size, 800)}; line-height: 1.2; color: ${SUN}; font-variant-numeric: tabular-nums; white-space: nowrap">{{ ${hole} }}</div></div>`;
// The run of right answers. Ten in a row turns the cell into a sunflower tile; a miss puts it back.
const runCell = (size, extra) => `<div style="box-sizing: border-box; border-radius: 12px; background: {{ runBg }}; border: 1px solid {{ runEdge }}; ${extra}; transition: background-color 160ms"><div style="font-size: 12px; color: {{ runLabel }}">In a row</div><div style="${figs(size, 800)}; line-height: 1.2; color: {{ runFg }}; font-variant-numeric: tabular-nums; white-space: nowrap">{{ streak }}</div></div>`;

// ---------- 3 Practice (Main) ----------
// The same stage is also the trouble drill (a fixed tune) and two frozen moments for the canvas (a preset).
function mainBoard({ title = 'Practice: the typing line', back = 'Home.dc.html', backLabel = 'Back to lessons', results = 'Results.dc.html', fixed = -1, preset = '' } = {}) {
  const S = 13, AL = 108, AREA = 242, W = 358, H = 296;
  const st = grandStaff({ S, xBar: 30, xEnd: 350, yTop: 50, width: W, height: H, label: 'Grand staff with a treble clef and a bass clef' });
  const rowTop = st.b[4] + 25;
  const blacks = [35.7, 87.4, 190.9, 242.6, 294.3].map((x) => `<div style="position: absolute; left: ${x}px; top: 0; width: 28px; height: 114px; background: ${BLACK_KEY}; border-radius: 0 0 5px 5px; pointer-events: none"></div>`).join('');
  const body = root(`<div style="display: flex; align-items: center; justify-content: space-between; height: 44px">
${iconLink(back, backLabel, I.back, true)}
<div style="text-align: center; min-width: 0">
<div style="font-size: 12px; color: ${ON_DARK}">{{ headSmall }}</div>
<h1 style="margin: 0; ${disp(18)}; white-space: nowrap">{{ headBig }}</h1>
</div>
${SOUND_BUTTON}
</div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">
${stageStat('Per minute', 'npm', 24, 'padding: 7px 10px')}
${stageStat('Right', 'acc', 24, 'padding: 7px 10px')}
${runCell(24, 'padding: 7px 10px')}
</div>
<div style="display: flex; align-items: center; gap: 10px; height: 14px">
<div role="progressbar" aria-label="Notes played" style="flex: 1; height: 6px; border-radius: 3px; background: rgba(255, 255, 255, 0.2); overflow: hidden"><div style="width: {{ barW }}; height: 6px; border-radius: 3px; background: ${SUN}; transition: width 160ms"></div></div>
<span style="font-size: 12px; color: ${ON_DARK}; font-variant-numeric: tabular-nums; white-space: nowrap">{{ progress }}</span>
</div>
<div style="position: relative; width: ${W}px; height: ${H}px; flex-shrink: 0; box-sizing: border-box; background: #FFFFFF; border-radius: 14px; overflow: hidden">
${typingLayer({ st, AL, H, rowTop, cursorW: 30, cursorTop: 28, boxW: 28, boxH: 24, boxFont: 16, count: 8, tsX: 93 })}
</div>
<div style="flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px">
<div aria-live="polite" style="text-align: center">
<sc-if value="{{ plain }}" hint-placeholder-val="{{ true }}">
<div style="font-size: 14px; line-height: 1.35; color: ${ON_COBALT}">{{ msg }}</div>
</sc-if>
<sc-if value="{{ reveal }}" hint-placeholder-val="{{ false }}">
<div style="${EYEBROW}; color: ${ON_DARK}">That was</div>
<div style="${disp(26, 900)}; color: ${SUN}; padding: 2px 0 5px">{{ revealTitle }}</div>
<div style="font-size: 13px; color: ${ON_COBALT}">{{ revealLine }}</div>
</sc-if>
</div>
<sc-if value="{{ over }}" hint-placeholder-val="{{ false }}">
<div style="display: flex; gap: 8px">
<sc-if value="{{ canHear }}" hint-placeholder-val="{{ false }}">
<button onClick="{{ hear }}" style="${STAGE_BTN}; min-width: 112px; padding: 0 14px; ${GHOST}">{{ hearLabel }}</button>
</sc-if>
<a href="${results}" style="${STAGE_BTN}; padding: 0 14px; display: flex; align-items: center; background: ${SUN}; color: ${NAVY}">See results</a>
<button onClick="{{ restart }}" style="${STAGE_BTN}; padding: 0 14px; ${GHOST}">Go again</button>
</div>
</sc-if>
</div>
<div style="position: relative; flex-shrink: 0; height: 200px; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px">
<sc-for list="{{ keys }}" as="k" hint-placeholder-count="7">
<button onClick="{{ k.press }}" aria-label="{{ k.aria }}" style="display: flex; align-items: flex-end; justify-content: center; padding: 0 0 12px; ${disp(24)}; color: ${NAVY}; background: {{ k.bg }}; border: 0; border-radius: 0 0 10px 10px; cursor: pointer; transition: background-color 120ms">{{ k.letter }}</button>
</sc-for>
${blacks}
</div>`, true);
  return page({
    title,
    body,
    logic: practiceLogic({ wide: false, S, st, AL, AREA, cursorHalf: 15, start: 'Tap the letter of the highlighted note.', fixed, preset }),
    props: fixed >= 0 ? {} : TUNE_PROP,
  });
}

// ---------- 1 Lessons (Home) ----------
function homeBoard() {
  // A treble clef, set large and faint in the band: the one piece of decoration, and it is the real glyph.
  const mark = `<svg aria-hidden="true" width="124" height="300" viewBox="0 0 124 300" style="position: absolute; right: 6px; top: 4px; display: block; pointer-events: none"><text x="2" y="230" style="${NM}; font-size: 172px; fill: #FFFFFF; fill-opacity: 0.1">&#x1D11E;</text></svg>`;
  const body = banded(`<div style="display: flex; align-items: center; justify-content: space-between; height: 44px">
<h1 style="margin: 0; ${disp(24)}">Piano Tutor</h1>
${iconLink('Options.dc.html', 'Practice options', I.sliders, true)}
</div>
<div style="${EYEBROW}; color: ${SUN}">Today · lesson ${TODAY} of 10</div>
<h2 style="margin: 0; ${disp(34)}">${LESSONS[TODAY - 1][0]}</h2>
<div style="font-size: 14px; line-height: 1.4; color: ${ON_COBALT}">Adds treble F and bass G, one step inside your clef notes. Unlocks four tunes.</div>
<div style="display: flex; align-items: center; gap: 16px; margin-bottom: 4px; font-size: 13px; color: #FFFFFF"><span style="display: flex; align-items: center; gap: 8px">${pips(1, 4, SUN, '#FFFFFF')}Tunes played: 1 of 4</span><span>Best: 38 a minute</span></div>
${sunny('Main.dc.html', 'Continue lesson')}
<a href="NewNotes.dc.html" style="height: 44px; margin-bottom: -10px; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 600; color: #FFFFFF; text-decoration: underline">See the new notes again</a>`, `<a href="Trouble.dc.html" style="min-height: 44px; box-sizing: border-box; display: flex; align-items: center; gap: 10px; padding: 0 12px; background: #FFFFFF; border: 1px solid ${LINE}; border-radius: 12px; font-size: 13px">${TROUBLE_PIPS}<span style="flex: 1; min-width: 0"><span style="font-weight: 700">Warm-up:</span> bass G, treble F, bass A</span><span style="display: flex; color: ${COBALT}">${I.arrow}</span></a>
<div style="${EYEBROW}; color: ${MUTED}">All lessons · each one adds a mirror pair</div>
<ol style="list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
${LESSONS.map(lessonCell).join('\n')}
</ol>
${nav('home')}`, { mark });
  return page({ title: 'Lessons', body });
}

// ---------- 2 New notes ----------
function newNotesBoard() {
  const st = grandStaff({ S: 15, xBar: 36, xEnd: 350, yTop: 44, width: 358, height: 290, label: 'Grand staff showing middle C on both staves, treble G, bass F, and the new pair: treble F and bass G' });
  const mid = (st.t[4] + st.b[0]) / 2;
  const cols = [
    { x: 136, d: 0, bass: false, color: KNOWN, text: 'C' }, { x: 136, d: 0, bass: true, color: KNOWN, text: 'C' },
    { x: 208, d: 4, bass: false, color: KNOWN, text: 'G' }, { x: 208, d: -4, bass: true, color: KNOWN, text: 'F' },
    { x: 288, d: 3, bass: false, color: ACCENT, text: 'F' }, { x: 288, d: -3, bass: true, color: ACCENT, text: 'G' },
  ];
  let inner = `<line x1="96" y1="${mid}" x2="350" y2="${mid}" style="stroke: ${ACCENT}; stroke-width: 1.2; stroke-dasharray: 5 4"></line>` + label(346, mid - 6, 'mirror line', { color: ACCENT, size: 11, weight: 500, anchor: 'end' });
  // The new pair is marked the way a teacher would: a stroke of sunflower highlighter over each note. The staff shows through.
  for (const c of cols) if (c.color === ACCENT) inner += `<circle cx="${c.x}" cy="${r(st.y(c.d, c.bass))}" r="24" style="fill: ${SUN}; fill-opacity: 0.45"></circle>`;
  for (const c of cols) inner += note(st, c) + label(c.x + (c.color === ACCENT ? 37 : 22), st.y(c.d, c.bass) + 5, c.text, { color: c.color === ACCENT ? ACCENT : MUTED, size: 15, weight: 700, halo: true });
  const names = ['middle C, written on the treble staff', 'middle C, written on the bass staff', 'treble G', 'bass F', 'treble F, the new note', 'bass G, the new note'];
  const handlers = ['playC4', 'playC4', 'playG4', 'playF3', 'playF4', 'playG3'];
  const buttons = cols.map((c, i) => `<button onClick="{{ ${handlers[i]} }}" aria-label="Play ${names[i]}" style="position: absolute; left: ${r(c.x - 24)}px; top: ${r(st.y(c.d, c.bass) - 24)}px; width: 48px; height: 48px; padding: 0; background: transparent; border: 0; border-radius: 50%; cursor: pointer"></button>`).join('\n');
  const fact = (head, text) => `<div style="display: flex; gap: 10px; align-items: baseline"><span style="width: 76px; flex-shrink: 0; font-size: 13px; font-weight: 700; color: ${ACCENT}">${head}</span><span style="font-size: 14px; line-height: 1.4; color: ${TEXT2}">${text}</span></div>`;
  const body = root(`<div style="display: flex; align-items: center; gap: 12px; height: 44px">
${iconLink('Home.dc.html', 'Back to lessons', I.back)}
<div style="${EYEBROW}; color: ${COBALT}">Lesson ${TODAY} of 10 · new notes</div>
</div>
<div style="display: flex; flex-direction: column; gap: 8px">
<h1 style="margin: 0; ${disp(34)}">${LESSONS[TODAY - 1][0]}</h1>
<div style="font-size: 15px; line-height: 1.4; color: ${TEXT2}">Treble F sits one step below your G. Bass G sits one step above your F. They mirror each other across middle C.</div>
</div>
<div style="position: relative; width: 358px; height: 290px; box-sizing: border-box; background: #FFFFFF; border: 1px solid ${LINE}; border-radius: 14px; overflow: hidden">
${st.wrap(inner)}
${buttons}
</div>
<div style="font-size: 13px; color: ${MUTED}; text-align: center">Tap any note to hear it.</div>
${card(`${fact('Treble F', 'First space of the treble staff, just under the G line.')}
${fact('Bass G', 'Top space of the bass staff, just over the F line.')}`, 'padding: 14px; display: flex; flex-direction: column; gap: 10px')}
<div style="margin-top: auto; display: flex; flex-direction: column">${primary('Main.dc.html', 'Start typing')}</div>`);
  const logic = String.raw`class Component extends DCLogic {
${TONE}
componentWillUnmount() {
if (this.audio) { try { this.audio.close(); } catch (e) {} }
}
renderVals() {
return {
playC4: () => this.tone(60),
playG4: () => this.tone(67),
playF3: () => this.tone(53),
playF4: () => this.tone(65),
playG3: () => this.tone(55),
};
}
}`;
  return page({ title: 'New notes: inside the clefs', body, logic });
}

// ---------- 4 Results ----------
function resultsBoard() {
  const st = grandStaff({ S: 10, xBar: 28, xEnd: 350, yTop: 44, width: 358, height: 226, label: 'Grand staff showing the seven notes of this tune with the average answer time for each' });
  const rows = [
    { x: 100, d: -3, bass: true, color: BAD, t: '1.7 s', text: 'G' }, { x: 138, d: -2, bass: true, color: AMBER, t: '1.1 s', text: 'A' }, { x: 176, d: -1, bass: true, color: OK, t: '0.9 s', text: 'B' },
    { x: 214, d: 0, bass: false, color: OK, t: '0.6 s', text: 'C' }, { x: 252, d: 1, bass: false, color: OK, t: '0.7 s', text: 'D' }, { x: 290, d: 2, bass: false, color: OK, t: '0.8 s', text: 'E' }, { x: 328, d: 3, bass: false, color: AMBER, t: '1.3 s', text: 'F' },
  ];
  let inner = '';
  for (const c of rows) inner += note(st, c) + label(c.x, 22, c.text, { color: c.color, size: 13, weight: 700 }) + label(c.x, 214, c.t, { color: c.color, size: 12, weight: 600 });
  const key = (color, text) => `<span style="display: flex; align-items: center; gap: 6px"><span style="width: 12px; height: 9px; border-radius: 50%; background: ${color}; transform: rotate(-22deg)"></span>${text}</span>`;
  // The reveal is the reward, so the tune's name gets the sunflower band and the biggest type in the app.
  const body = banded(`<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding-top: 4px">
<h1 style="margin: 0; ${EYEBROW}">Tune complete</h1>
<div style="font-size: 12px; font-weight: 600">Lesson ${TODAY} · tune 2 of 4</div>
</div>
<div style="display: flex; flex-direction: column; gap: 2px; padding-top: 6px">
<div style="font-size: 13px; font-weight: 600">That was</div>
<div style="${disp(42, 900)}">Yankee Doodle</div>
<div style="font-size: 13px; padding-top: 4px">Traditional, 18th century</div>
</div>`, `${card(`<div style="display: flex; align-items: baseline; gap: 10px"><span style="${figs(52)}; line-height: 1; color: ${COBALT}; font-variant-numeric: tabular-nums">44</span><span style="font-size: 15px; color: ${TEXT2}">notes a minute</span></div>
<div style="font-size: 14px; font-weight: 700; color: ${OK}">New best. Your last best was 38.</div>
<div style="display: flex; gap: 16px; font-size: 13px; color: ${TEXT2}"><span>27 of 28 right (96%)</span><span>Longest run 20</span><span>Goal 60</span></div>`, 'padding: 12px 14px; display: flex; flex-direction: column; gap: 6px')}
${card(`<div style="padding: 12px 14px 0; font-size: 13px; font-weight: 700">Average time per note</div>
<div style="position: relative; width: 356px; height: 226px">${st.wrap(inner)}</div>
<div style="padding: 0 14px 12px; display: flex; gap: 14px; font-size: 12px; color: ${TEXT2}">${key(OK, 'Instant')}${key(AMBER, 'Getting there')}${key(BAD, 'Still counting')}</div>
<a href="Trouble.dc.html" style="min-height: 44px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 14px; border-top: 1px solid ${LINE}; font-size: 13px"><span>Slowest: <span style="font-weight: 700; color: ${BAD}">bass G</span>, 1.7 s</span><span style="display: flex; align-items: center; gap: 4px; font-weight: 700; color: ${COBALT}">Trouble notes${I.arrow}</span></a>`, 'overflow: hidden')}
${card(`<div style="display: flex; justify-content: space-between; font-size: 13px"><span style="font-weight: 700">Next: outside the clefs</span><span style="color: ${TEXT2}">6 of 9 notes under 1 s</span></div>
<div style="height: 10px; border-radius: 5px; background: ${TINT}; overflow: hidden"><div style="width: 67%; height: 10px; border-radius: 5px; background: ${COBALT}"></div></div>
<div style="font-size: 12px; line-height: 1.4; color: ${MUTED}">Unlocks when every note is right in under a second. 2 of 4 tunes played.</div>`, 'padding: 12px 14px; display: flex; flex-direction: column; gap: 8px')}
<div style="margin-top: auto; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">${secondary('Tunes.dc.html', 'Tunes')}${primary('Main.dc.html', 'Next tune')}</div>`, { bg: SUN, color: NAVY });
  return page({ title: 'Results', body });
}

// ---------- 7 Tunes ----------
function tunesBoard() {
  const section = (name, rows) => `<section style="display: flex; flex-direction: column; gap: 6px"><h2 style="margin: 0; ${EYEBROW}; color: ${MUTED}">${name}</h2>${tuneList(rows, 'Main.dc.html')}</section>`;
  const body = banded(`<div style="display: flex; align-items: center; justify-content: space-between; height: 44px">
<h1 style="margin: 0; ${disp(30)}">Tunes</h1>
${iconLink('Options.dc.html', 'Practice options', I.sliders, true)}
</div>
<div style="font-size: 14px; line-height: 1.4; color: ${ON_COBALT}">Real melodies, one note at a time. A new tune keeps its name until you finish it.</div>`, `${section('Lesson 3 · Inner lines', TUNES_3)}
${section('Lesson 4 · Inside the clefs', TUNES_4)}
${section('Later lessons', [{ kind: 'locked', title: 'More tunes', sub: 'Each lesson unlocks tunes that use its new pair' }])}
${nav('tunes')}`);
  return page({ title: 'Tunes', body });
}

// ---------- 5 Progress ----------
function progressBoard() {
  // The two headline counts, set as figures: the same words as before, with the numbers given the display face.
  const count = (n, text) => `<span style="display: flex; align-items: baseline; gap: 6px"><span style="${figs(34)}; line-height: 1; color: ${SUN}">${n}</span><span style="font-size: 13px; color: #FFFFFF">${text}</span></span>`;
  const body = banded(`<h1 style="margin: 0; padding-top: 6px; ${disp(30)}">Your staff</h1>
<div style="display: flex; align-items: baseline; gap: 20px">${count(9, 'of 21 notes unlocked')}${count(6, 'instant')}</div>`, `${card(`<div style="padding: 12px 14px 0; font-size: 13px; font-weight: 700">Every note, in mirror pairs</div>
<div style="position: relative; width: 356px; height: 226px">${mirrorChart()}</div>
<div style="padding: 0 14px 12px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 14px; font-size: 12px; color: ${TEXT2}">${LEGEND}</div>`, 'overflow: hidden')}
${card(`<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 13px; font-weight: 700">Notes a minute, this week</span><span style="font-size: 12px; color: ${MUTED}">Goal 60</span></div>
<div style="position: relative; display: flex; align-items: flex-end; gap: 10px; height: 124px"><div aria-hidden="true" style="position: absolute; left: 0; right: 0; bottom: 116px; border-top: 1.5px dashed ${LOCKED}"></div>${weekBars()}</div>`, 'padding: 14px; display: flex; flex-direction: column; gap: 10px')}
<a href="Trouble.dc.html" style="min-height: 56px; box-sizing: border-box; display: flex; align-items: center; gap: 10px; padding: 0 14px; background: #FFFFFF; border: 1px solid ${LINE}; border-radius: 14px">${TROUBLE_PIPS}<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 700">Trouble notes</span><span style="display: block; font-size: 12px; color: ${MUTED}">Bass G · treble F · bass A</span></span><span style="display: flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 700; color: ${COBALT}">Drill${I.arrow}</span></a>
${nav('progress')}`);
  return page({ title: 'Progress: your staff', body });
}

// ---------- 6 Options ----------
function optionsBoard() {
  // Choices sit in a tinted track; the chosen one is a cobalt pill. Switches are cobalt when on.
  const seg = (name, opts, on) => `<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px"><span style="font-size: 14px">${name}</span><span role="group" aria-label="${name}" style="display: flex; flex-shrink: 0; gap: 2px; padding: 2px; background: ${TINT}; border-radius: 10px">${opts.map((o, i) => `<button aria-pressed="${i === on}" style="height: 30px; min-width: 50px; padding: 0 10px; border: 0; border-radius: 8px; background: ${i === on ? COBALT : 'transparent'}; color: ${i === on ? '#FFFFFF' : NAVY}; font-size: 13px; font-weight: 600; white-space: nowrap; cursor: pointer">${o}</button>`).join('')}</span></div>`;
  const sw = (name, on) => `<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px"><span style="font-size: 14px">${name}</span><button aria-pressed="${on}" aria-label="${name}" style="position: relative; flex-shrink: 0; width: 48px; height: 28px; box-sizing: border-box; padding: 0; border: 1.5px solid ${on ? COBALT : LOCKED}; border-radius: 14px; background: ${on ? COBALT : '#FFFFFF'}; cursor: pointer"><span style="position: absolute; top: 3px; left: ${on ? 23 : 3}px; width: 19px; height: 19px; border-radius: 50%; background: ${on ? '#FFFFFF' : LOCKED}"></span></button></div>`;
  const act = (name, labels) => `<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px"><span style="font-size: 14px">${name}</span><span style="display: flex; flex-shrink: 0; gap: 6px">${labels.map((l) => `<button style="height: 32px; padding: 0 12px; border: 1.5px solid ${COBALT}; border-radius: 8px; background: #FFFFFF; color: ${COBALT}; font-size: 13px; font-weight: 600; white-space: nowrap; cursor: pointer">${l}</button>`).join('')}</span></div>`;
  const group = (name, inner) => `<section style="display: flex; flex-direction: column; gap: 4px"><h2 style="margin: 0; ${EYEBROW}; color: ${COBALT}">${name}</h2>${card(inner, 'padding: 2px 14px; display: flex; flex-direction: column')}</section>`;
  const body = root(`<div style="display: flex; align-items: center; gap: 12px; height: 44px">
${iconLink('Home.dc.html', 'Back to lessons', I.back)}
<h1 style="margin: 0; ${disp(26)}">Practice options</h1>
</div>
${group('Hints', seg('Explain answers', ['Misses', 'Always', 'Never'], 0) + seg('Tune names', ['After playing', 'Always'], 0))}
${group('Sound', seg('Note sound', ['Piano', 'Off'], 0) + sw('Sound on a wrong note', true) + sw('Play the tune back at the end', false))}
${group('Pace', seg('Pace cursor', ['Off', 'Goal', 'Best'], 1) + seg('Goal, notes a minute', ['40', '60', '80'], 1) + sw('Hide notes just before the cursor', false))}
${group('Staff', seg('Clefs', ['Both', 'Treble', 'Bass'], 0) + sw('Middle C on both staves', true))}
${group('Keys', seg('Layout', ['Piano', 'A to G'], 0))}
${group('This device', act('Saved progress', ['Back up', 'Restore']))}`);
  return page({ title: 'Practice options', body });
}

// ---------- wide screens: fluid pages for a laptop or tablet browser ----------
const WIDE_H = { home: 973, practice: 691, welcome: 574, lessonDone: 554, trouble: 620, drillResult: 543 };
const wideRoot = (inner, attrs = '', field = false) =>
  `<div${attrs} style="min-height: 100vh; box-sizing: border-box; background: ${field === true ? NAVY : field || GROUND}; color: ${field ? '#FFFFFF' : NAVY}; ${UI}; padding: 24px 4% 32px">\n<div style="max-width: 1120px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px">\n${inner}\n</div>\n</div>`;

// The lesson 4 pair on a small staff, against the notes already known. Used on the wide lessons page and at the end of lesson 3.
function pairPreview() {
  const ps = grandStaff({ S: 9, xBar: 26, xEnd: 262, yTop: 26, width: 272, height: 172, label: 'Grand staff showing the notes you know in grey and the new pair, treble F and bass G, in blue' });
  const pcols = [
    { x: 100, d: 0, bass: false, color: KNOWN, text: 'C' }, { x: 100, d: 0, bass: true, color: KNOWN, text: 'C' },
    { x: 156, d: 4, bass: false, color: KNOWN, text: 'G' }, { x: 156, d: -4, bass: true, color: KNOWN, text: 'F' },
    { x: 214, d: 3, bass: false, color: ACCENT, text: 'F' }, { x: 214, d: -3, bass: true, color: ACCENT, text: 'G' },
  ];
  // The new pair carries the same highlighter stroke as on the phone's New notes screen.
  let pin = '';
  for (const c of pcols) if (c.color === ACCENT) pin += `<circle cx="${c.x}" cy="${r(ps.y(c.d, c.bass))}" r="15" style="fill: ${SUN}; fill-opacity: 0.45"></circle>`;
  for (const c of pcols) pin += note(ps, c) + label(c.x + (c.color === ACCENT ? 24 : 17), ps.y(c.d, c.bass) + 4.5, c.text, { color: c.color === ACCENT ? ACCENT : MUTED, size: 13, weight: 700, halo: true });
  return ps.wrap(pin);
}

// ---------- 8 Wide: lessons, tunes and progress ----------
function wideHomeBoard() {
  const body = wideRoot(`<div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 44px">
<h1 style="margin: 0; ${disp(28)}">Piano Tutor</h1>
<button aria-label="Practice options" style="${ICON_BOX}; ${ON_PAPER}; cursor: pointer">${I.sliders}</button>
</div>
<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 24px">
<div style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 16px">
<div style="padding: 24px; display: flex; flex-wrap: wrap; align-items: center; gap: 16px 24px; background: ${COBALT}; color: #FFFFFF; border-radius: 20px">
<div style="flex: 1 1 260px; min-width: 0; display: flex; flex-direction: column; gap: 8px">
<div style="${EYEBROW}; color: ${SUN}">Today · lesson ${TODAY} of 10</div>
<h2 style="margin: 0; ${disp(38)}">${LESSONS[TODAY - 1][0]}</h2>
<div style="font-size: 15px; line-height: 1.4; color: ${ON_COBALT}">Adds treble F and bass G, one step inside your clef notes. They mirror each other across middle C.</div>
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; font-size: 13px"><span style="display: flex; align-items: center; gap: 8px">${pips(1, 4, SUN, '#FFFFFF')}Tunes played: 1 of 4</span><span>Best: 38 a minute</span></div>
${sunny('WidePractice.dc.html', 'Continue lesson', 'align-self: flex-start; margin-top: 6px; padding: 0 28px')}
</div>
<div style="position: relative; width: 272px; height: 172px; flex-shrink: 0; background: #FFFFFF; border-radius: 12px; overflow: hidden">${pairPreview()}</div>
</div>
<h2 style="margin: 4px 0 0; ${EYEBROW}; color: ${MUTED}">All lessons · each one adds a mirror pair</h2>
<ol style="list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
${LESSONS.map(lessonCell).join('\n')}
</ol>
</div>
<div style="flex: 1 1 380px; min-width: 0; display: flex; flex-direction: column; gap: 16px">
${card(`<div style="display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px"><h2 style="margin: 0; ${disp(18)}">Tunes in this lesson</h2><span style="display: flex; align-items: center; gap: 8px; font-size: 12px; color: ${MUTED}">${pips(1, 4, COBALT, LOCKED)}1 of 4 played</span></div>
${tuneList(TUNES_4, 'WidePractice.dc.html', 48)}`, 'padding: 14px 16px; display: flex; flex-direction: column; gap: 8px')}
${card(`<div style="padding: 14px 16px 0; display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px"><h2 style="margin: 0; ${disp(18)}">Your staff</h2><span style="font-size: 12px; color: ${MUTED}">9 of 21 notes unlocked · 6 instant</span></div>
<div style="position: relative; width: 358px; max-width: 100%; height: 226px; margin: 0 auto">${mirrorChart()}</div>
<div style="padding: 0 16px 14px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 14px; font-size: 12px; color: ${TEXT2}">${LEGEND}</div>
<a href="WideTrouble.dc.html" style="min-height: 48px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; padding: 8px 16px; border-top: 1px solid ${LINE}; font-size: 13px"><span style="display: flex; align-items: center; gap: 8px">${TROUBLE_PIPS}<span><span style="font-weight: 700">Trouble notes:</span> bass G, treble F, bass A</span></span><span style="display: flex; align-items: center; gap: 4px; font-weight: 700; color: ${COBALT}">Drill these${I.arrow}</span></a>`, 'overflow: hidden')}
${card(`<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px"><h2 style="margin: 0; ${disp(18)}">Notes a minute, this week</h2><span style="font-size: 12px; color: ${MUTED}">Goal 60</span></div>
<div style="position: relative; display: flex; align-items: flex-end; gap: 10px; height: 124px"><div aria-hidden="true" style="position: absolute; left: 0; right: 0; bottom: 116px; border-top: 1.5px dashed ${LOCKED}"></div>${weekBars()}</div>`, 'padding: 14px 16px; display: flex; flex-direction: column; gap: 10px')}
</div>
</div>`);
  return page({ title: 'Lessons, tunes and progress on a wide screen', body, preview: { width: 1280, height: WIDE_H.home } });
}

// ---------- 9 Wide: practice ----------
function widePracticeBoard({ title = 'Practice on a wide screen', back = 'WideHome.dc.html', backLabel = 'Back to lessons', done = ['WideHome.dc.html', 'Lessons and progress'], fixed = -1, preset = '' } = {}) {
  const S = 16, AL = 144, AR = 16, H = 364;
  const st = grandStaff({ S, xBar: 44, yTop: 60, height: H, fluid: true, padR: AR, label: 'Grand staff with a treble clef and a bass clef' });
  const rowTop = st.b[4] + 30;
  const blacks = [1, 2, 4, 5, 6].map((j) => `<div style="position: absolute; left: calc((100% + 4px) * ${j} / 7 - 2px - 4.5%); top: 0; width: 9%; height: 88px; background: ${BLACK_KEY}; border-radius: 0 0 5px 5px; pointer-events: none"></div>`).join('');
  const body = wideRoot(`<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px">
<div style="display: flex; align-items: center; gap: 12px">
${iconLink(back, backLabel, I.back, true)}
<div>
<div style="font-size: 12px; color: ${ON_DARK}">{{ headSmall }}</div>
<h1 style="margin: 0; ${disp(26)}; color: {{ headColor }}; transition: color 200ms">{{ headBig }}</h1>
</div>
</div>
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px">
${stageStat('Per minute', 'npm', 22, 'min-width: 96px; padding: 5px 12px')}
${stageStat('Right', 'acc', 22, 'min-width: 96px; padding: 5px 12px')}
${runCell(22, 'min-width: 96px; padding: 5px 12px')}
${stageStat('Notes', 'progress', 22, 'min-width: 96px; padding: 5px 12px')}
${SOUND_BUTTON}
</div>
</div>
<div ref="{{ setBox }}" style="position: relative; height: ${H}px; background: #FFFFFF; border-radius: 16px; overflow: hidden">
${typingLayer({ st, AL, H, rowTop, cursorW: 48, cursorTop: 30, boxW: 34, boxH: 28, boxFont: 19, count: 12, tsX: 121 })}
</div>
<div style="display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 16px 32px">
<div style="flex: 1 1 320px; min-width: 0; max-width: 480px; min-height: 184px; display: flex; flex-direction: column; gap: 10px">
<label style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; font-weight: 700">Type the notes</span><input type="text" readonly="readonly" placeholder="Click here, then type A to G" style="height: 48px; box-sizing: border-box; padding: 0 14px; font-family: inherit; font-size: 15px; color: ${NAVY}; background: #FFFFFF; border: 2px solid ${SUN}; border-radius: 12px"></label>
<div aria-live="polite" style="min-height: 22px; font-size: 15px; line-height: 1.45; color: ${ON_COBALT}">{{ msg }}</div>
<sc-if value="{{ over }}" hint-placeholder-val="{{ false }}">
<div style="display: flex; flex-wrap: wrap; gap: 8px">
<sc-if value="{{ canHear }}" hint-placeholder-val="{{ false }}">
<button onClick="{{ hear }}" style="${STAGE_BTN}; min-width: 112px; padding: 0 16px; ${GHOST}">{{ hearLabel }}</button>
</sc-if>
<a href="${done[0]}" style="${STAGE_BTN}; padding: 0 16px; display: flex; align-items: center; background: ${SUN}; color: ${NAVY}">${done[1]}</a>
<button onClick="{{ restart }}" style="${STAGE_BTN}; padding: 0 16px; ${GHOST}">Go again</button>
</div>
</sc-if>
</div>
<div style="flex: 1 1 420px; min-width: 0; max-width: 560px; position: relative; height: 152px; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px">
<sc-for list="{{ keys }}" as="k" hint-placeholder-count="7">
<button onClick="{{ k.press }}" aria-label="{{ k.aria }}" style="display: flex; align-items: flex-end; justify-content: center; padding: 0 0 10px; ${disp(22)}; color: ${NAVY}; background: {{ k.bg }}; border: 0; border-radius: 0 0 10px 10px; cursor: pointer; transition: background-color 120ms">{{ k.letter }}</button>
</sc-for>
${blacks}
</div>
</div>`, ' onKeyDown="{{ onKey }}"', true);
  return page({
    title,
    body,
    logic: practiceLogic({ wide: true, S, st, AL, AR, cursorHalf: 24, start: 'Type the letter of the highlighted note, or tap a key.', fixed, preset }),
    props: fixed >= 0 ? {} : TUNE_PROP,
    preview: { width: 1280, height: WIDE_H.practice },
  });
}

// ---------- trouble notes: sample data shared by the screens ----------
// The three unlocked notes that cost the most time, slowest first, each with the pattern behind it.
const TROUBLE = [
  { d: -3, bass: true, name: 'Bass G', letter: 'G', color: BAD, time: '1.7 s', seen: 'Missed 4 of the last 10.', why: 'You usually type E: on the treble staff that space is E.' },
  { d: 3, bass: false, name: 'Treble F', letter: 'F', color: AMBER, time: '1.3 s', seen: 'Missed 2 of the last 10.', why: 'You type E, one step low.' },
  { d: -2, bass: true, name: 'Bass A', letter: 'A', color: AMBER, time: '1.1 s', seen: 'No misses in the last 10.', why: 'Right, but you stop to work it out.' },
];
const TROUBLE_PIPS = `<span aria-hidden="true" style="display: flex; gap: 3px; flex-shrink: 0">${TROUBLE.map((t) => `<span style="width: 12px; height: 9px; border-radius: 50%; transform: rotate(-22deg); background: ${t.color}"></span>`).join('')}</span>`;

// ---------- 10 First launch ----------
function welcomeBoard() {
  const st = grandStaff({ S: 14, xBar: 36, xEnd: 344, yTop: 38, width: 358, height: 272, label: 'Grand staff showing the three starting notes: middle C on both staves, treble G and bass F' });
  const cols = [
    { x: 156, d: 0, bass: false, text: 'C' }, { x: 156, d: 0, bass: true, text: 'C' },
    { x: 262, d: 4, bass: false, text: 'G' }, { x: 262, d: -4, bass: true, text: 'F' },
  ];
  // Each clef points at one line. A highlighter stroke runs along that line from the clef to its note.
  let inner = '';
  for (const c of cols) if (c.d !== 0) inner += `<rect x="${st.xBar}" y="${r(st.y(c.d, c.bass) - 4)}" width="${c.x - 22 - st.xBar}" height="8" style="fill: ${SUN}; fill-opacity: 0.45"></rect>`;
  for (const c of cols) inner += `<circle cx="${c.x}" cy="${r(st.y(c.d, c.bass))}" r="22" style="fill: ${SUN}; fill-opacity: 0.45"></circle>`;
  for (const c of cols) inner += note(st, { ...c, color: ACCENT }) + label(c.x + 35, st.y(c.d, c.bass) + 5, c.text, { color: ACCENT, size: 15, weight: 700, halo: true });
  const names = ['middle C, written below the treble staff', 'middle C, written above the bass staff', 'treble G', 'bass F'];
  const handlers = ['playC4', 'playC4', 'playG4', 'playF3'];
  const buttons = cols.map((c, i) => `<button onClick="{{ ${handlers[i]} }}" aria-label="Play ${names[i]}" style="position: absolute; left: ${r(c.x - 24)}px; top: ${r(st.y(c.d, c.bass) - 24)}px; width: 48px; height: 48px; padding: 0; background: transparent; border: 0; border-radius: 50%; cursor: pointer"></button>`).join('\n');
  const fact = (head, text) => `<div style="display: flex; gap: 10px; align-items: baseline"><span style="width: 76px; flex-shrink: 0; font-size: 13px; font-weight: 700; color: ${SUN}">${head}</span><span style="font-size: 14px; line-height: 1.4">${text}</span></div>`;
  const body = root(`<div style="display: flex; align-items: center; height: 44px"><div style="${disp(24)}">Piano Tutor</div></div>
<div style="display: flex; flex-direction: column; gap: 8px">
<div style="${EYEBROW}; color: ${SUN}">A typing tutor for the staff</div>
<h1 style="margin: 0; ${disp(34)}">Read notes as fast as you type</h1>
<div style="font-size: 15px; line-height: 1.4; color: ${ON_COBALT}">Real tunes move across the staff and you type each note's letter. You start with three notes.</div>
</div>
<div style="position: relative; width: 358px; height: 272px; flex-shrink: 0; box-sizing: border-box; background: #FFFFFF; border-radius: 14px; overflow: hidden">
${st.wrap(inner)}
${buttons}
</div>
<div style="font-size: 13px; color: ${ON_COBALT}; text-align: center">Tap a note to hear it.</div>
<div style="display: flex; flex-direction: column; gap: 8px">
${fact('Middle C', 'On its own short line, between the two staves.')}
${fact('Treble G', 'The treble clef curls round the G line.')}
${fact('Bass F', 'The two dots of the bass clef sit either side of the F line.')}
</div>
<div style="margin-top: auto; display: flex; flex-direction: column; gap: 10px">
${sunny('Main.dc.html', 'Start lesson 1')}
<div style="font-size: 12px; color: ${ON_COBALT}; text-align: center">No account. Your progress is saved on this device.</div>
</div>`, COBALT);
  const logic = String.raw`class Component extends DCLogic {
${TONE}
componentWillUnmount() {
if (this.audio) { try { this.audio.close(); } catch (e) {} }
}
renderVals() {
return {
playC4: () => this.tone(60),
playG4: () => this.tone(67),
playF3: () => this.tone(53),
};
}
}`;
  return page({ title: 'First launch', body, logic });
}

// ---------- 13 Lesson complete ----------
function lessonDoneBoard() {
  // The end of lesson 3, so that its unlock is the lesson the rest of the canvas is in.
  const body = banded(`<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding-top: 4px">
<h1 style="margin: 0; ${EYEBROW}">Lesson 3 complete</h1>
<div style="font-size: 12px; font-weight: 600">3 of 10 lessons</div>
</div>
<div style="display: flex; flex-direction: column; gap: 2px; padding-top: 6px">
<div style="${disp(42, 900)}">Inner lines</div>
<div style="font-size: 14px; line-height: 1.4; padding-top: 4px">Treble E and bass A are now instant. That makes seven notes you read in under a second.</div>
</div>`, `<section style="display: flex; flex-direction: column; gap: 6px"><h2 style="margin: 0; ${EYEBROW}; color: ${MUTED}">Tunes you uncovered</h2>${tuneList(TUNES_3, 'Main.dc.html')}</section>
<div style="padding: 16px; display: flex; flex-direction: column; gap: 8px; background: ${COBALT}; color: #FFFFFF; border-radius: 16px">
<div style="${EYEBROW}; color: ${SUN}">Unlocked · lesson 4 of 10</div>
<h2 style="margin: 0; ${disp(28)}">${LESSONS[3][0]}</h2>
<div style="font-size: 14px; line-height: 1.4; color: ${ON_COBALT}">Adds treble F and bass G. Four new tunes, names hidden until you play them.</div>
<div style="position: relative; width: 272px; height: 172px; align-self: center; margin-top: 4px; background: #FFFFFF; border-radius: 12px; overflow: hidden">${pairPreview()}</div>
</div>
<div style="margin-top: auto; display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 8px">${secondary('Home.dc.html', 'All lessons')}${primary('NewNotes.dc.html', 'Meet the new notes')}</div>`, { bg: SUN, color: NAVY });
  return page({ title: 'Lesson complete', body });
}

// ---------- trouble notes: pieces shared by the phone and wide screens ----------
// The three trouble notes on a small staff, beside middle C and the two clef notes.
function troubleStaff(scale = false) {
  const st = grandStaff({ S: 10, xBar: 28, xEnd: 350, yTop: 36, width: 358, height: 212, scale, label: 'Grand staff showing your three trouble notes, treble F, bass A and bass G, beside middle C and the two clef notes' });
  const marks = [
    { x: 104, d: 0, bass: false, color: KNOWN, text: 'C' }, { x: 152, d: 4, bass: false, color: KNOWN, text: 'G' }, { x: 152, d: -4, bass: true, color: KNOWN, text: 'F' },
    ...TROUBLE.map((t, i) => ({ x: [314, 218, 266][i], d: t.d, bass: t.bass, color: t.color, text: t.letter, hot: true })),
  ];
  let inner = '';
  for (const c of marks) if (c.hot) inner += `<circle cx="${c.x}" cy="${r(st.y(c.d, c.bass))}" r="17" style="fill: ${SUN}; fill-opacity: 0.45"></circle>`;
  for (const c of marks) inner += note(st, c) + label(c.x, c.bass ? 202 : 20, c.text, { color: c.hot ? c.color : MUTED, size: 13, weight: 700 });
  return st.wrap(inner);
}
const troubleRow = (t, i) => `<li style="display: flex; align-items: flex-start; gap: 10px; padding: 9px 0${i ? `; border-top: 1px solid ${LINE}` : ''}"><span aria-hidden="true" style="width: 14px; height: 10px; margin-top: 4px; flex-shrink: 0; border-radius: 50%; transform: rotate(-22deg); background: ${t.color}"></span><span style="flex: 1; min-width: 0"><span style="display: flex; justify-content: space-between; gap: 8px; font-size: 14px; font-weight: 700"><span>${t.name}</span><span style="color: ${t.color}; font-variant-numeric: tabular-nums">${t.time}</span></span><span style="display: block; font-size: 13px; line-height: 1.4; color: ${TEXT2}">${t.seen} ${t.why}</span></span></li>`;
const TROUBLE_LIST = `<ul style="list-style: none; margin: 0; padding: 0">${TROUBLE.map(troubleRow).join('\n')}</ul>`;
const splitBar = (name, time, w, color) => `<div style="display: flex; align-items: center; gap: 10px"><span style="width: 84px; flex-shrink: 0; font-size: 13px">${name}</span><div aria-hidden="true" style="flex: 1; height: 10px; border-radius: 5px; background: ${TINT}; overflow: hidden"><div style="width: ${w}%; height: 10px; border-radius: 5px; background: ${color}"></div></div><span style="width: 40px; flex-shrink: 0; text-align: right; font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums">${time}</span></div>`;
const SPLIT_ROWS = `${splitBar('Treble staff', '0.8 s', 40, OK)}\n${splitBar('Bass staff', '1.3 s', 65, AMBER)}`;
const bigCount = (n, text) => `<span style="display: flex; align-items: baseline; gap: 6px"><span style="${figs(34)}; line-height: 1; color: ${SUN}">${n}</span><span style="font-size: 13px; color: #FFFFFF">${text}</span></span>`;
// One bar per note on a two-second scale: the ring is the time before the drill, the bar the time after, the dashed line one second.
const beforeAfter = (name, before, after, color, verdict) => `<div style="display: flex; flex-direction: column; gap: 6px">
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px"><span style="font-size: 14px; font-weight: 700">${name}</span><span style="font-size: 13px; color: ${TEXT2}; font-variant-numeric: tabular-nums">${before.toFixed(1)} s → <span style="font-weight: 700; color: ${color}">${after.toFixed(1)} s</span></span></div>
<div aria-hidden="true" style="position: relative; height: 10px; border-radius: 5px; background: ${TINT}"><div style="width: ${r(after * 50)}%; height: 10px; border-radius: 5px; background: ${color}"></div><div style="position: absolute; left: 50%; top: -4px; width: 0; height: 18px; border-left: 1.5px dashed ${LOCKED}"></div><div style="position: absolute; left: calc(${r(before * 50)}% - 6px); top: -1px; width: 12px; height: 12px; box-sizing: border-box; border-radius: 50%; border: 2px solid ${NAVY}; background: #FFFFFF"></div></div>
<div style="font-size: 12px; color: ${MUTED}">${verdict}</div>
</div>`;
const beforeAfterCard = (head) => `<div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 12px">${head}<span style="font-size: 12px; color: ${MUTED}">Ring before · bar after · line 1 s</span></div>
${beforeAfter('Bass G', 1.7, 1.2, AMBER, 'Faster, and no longer mistaken for E. Still on the list.')}
${beforeAfter('Treble F', 1.3, 0.9, OK, 'Instant. Off the list.')}
${beforeAfter('Bass A', 1.1, 0.9, OK, 'Instant. Off the list.')}`;
const bullet = (text) => `<li style="display: flex; gap: 8px; align-items: baseline"><span aria-hidden="true" style="width: 8px; height: 6px; flex-shrink: 0; border-radius: 50%; transform: rotate(-22deg); background: ${COBALT}"></span><span>${text}</span></li>`;
const bullets = (items) => `<ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; font-size: 13px; line-height: 1.4; color: ${TEXT2}">\n${items.map(bullet).join('\n')}\n</ul>`;
const meter = (pct, text) => `<div style="display: flex; align-items: center; gap: 10px"><div aria-hidden="true" style="flex: 1; height: 10px; border-radius: 5px; background: ${TINT}; overflow: hidden"><div style="width: ${pct}%; height: 10px; border-radius: 5px; background: ${COBALT}"></div></div><span style="font-size: 12px; color: ${TEXT2}; white-space: nowrap">${text}</span></div>`;
const AFTER_DRILL = ['Bass G opens your next warm-up.', 'Tune 3 moves to the front: it has the most bass Gs.', 'Lesson 5 unlocks when every note is under a second.'];

// ---------- 14 Trouble notes ----------
function troubleBoard() {
  const body = banded(`<div style="display: flex; align-items: center; gap: 12px; height: 44px">
${iconLink('Progress.dc.html', 'Back to progress', I.back, true)}
<h1 style="margin: 0; ${disp(30)}">Trouble notes</h1>
</div>
<div style="font-size: 14px; line-height: 1.4; color: ${ON_COBALT}">Every answer is logged. These three notes cost you the most time, so they come back most often.</div>`, `<div style="position: relative; width: 358px; height: 212px; flex-shrink: 0; box-sizing: border-box; background: #FFFFFF; border: 1px solid ${LINE}; border-radius: 14px; overflow: hidden">${troubleStaff()}</div>
${card(TROUBLE_LIST, 'padding: 3px 14px')}
${card(`<div style="font-size: 13px; font-weight: 700">Average time to read a note</div>
${SPLIT_ROWS}`, 'padding: 12px 14px; display: flex; flex-direction: column; gap: 8px')}
<div style="margin-top: auto; display: flex; flex-direction: column">${primary('TroubleDrill.dc.html', 'Start a 2-minute drill')}</div>`);
  return page({ title: 'Trouble notes', body });
}

// ---------- 16 Drill result ----------
function drillResultBoard() {
  const body = banded(`<div style="${EYEBROW}; color: ${SUN}; padding-top: 6px">Drill complete</div>
<h1 style="margin: 0; ${disp(30)}">Trouble notes</h1>
<div style="display: flex; align-items: baseline; gap: 20px">${bigCount(27, 'of 29 right')}${bigCount(41, 'a minute')}</div>`, `${card(beforeAfterCard('<span style="font-size: 13px; font-weight: 700">Before and after</span>'), 'padding: 14px; display: flex; flex-direction: column; gap: 14px')}
${card(`<div style="font-size: 13px; font-weight: 700">What changes now</div>
${bullets(AFTER_DRILL)}
${meter(89, '8 of 9 notes under 1 s')}`, 'padding: 14px; display: flex; flex-direction: column; gap: 10px')}
<div style="margin-top: auto; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">${secondary('TroubleDrill.dc.html', 'Drill again')}${primary('Home.dc.html', 'Back to lessons')}</div>`);
  return page({ title: 'Drill result', body });
}

// ---------- the mark: middle C ----------
// A quarter note on its ledger line, drawn on a 100-unit square: the one note the whole staff is measured from.
const MARK = `<rect x="24" y="72.8" width="52" height="4.4" fill="#FFFFFF"></rect><rect x="60.4" y="15" width="4" height="57" fill="${SUN}"></rect><ellipse cx="50" cy="75" rx="15" ry="11" transform="rotate(-22 50 75)" fill="${SUN}"></ellipse>`;
const appIcon = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="Piano Tutor icon" style="display: block; flex-shrink: 0; border-radius: ${r(size * 0.2237)}px"><rect width="100" height="100" fill="${COBALT}"></rect>${MARK}</svg>`;
const WALL = '#0B1033';

// ---------- 17 Home Screen ----------
function homeScreenBoard() {
  const tile = (art, text) => `<div style="display: flex; flex-direction: column; align-items: center; gap: 6px">${art}<div style="height: 14px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 500; line-height: 14px; color: #FFFFFF; white-space: nowrap">${text}</div></div>`;
  const blank = tile('<div style="width: 60px; height: 60px; border-radius: 13.4px; background: rgba(255, 255, 255, 0.16)"></div>', '<span style="width: 36px; height: 6px; border-radius: 3px; background: rgba(255, 255, 255, 0.3)"></span>');
  const cells = Array.from({ length: 20 }, (_, i) => (i === 5 ? tile(appIcon(60), 'Piano Tutor') : blank)).join('\n');
  const dock = Array.from({ length: 4 }, () => '<div style="width: 60px; height: 60px; border-radius: 13.4px; background: rgba(255, 255, 255, 0.22)"></div>').join('');
  const dot = (on) => `<span style="width: 7px; height: 7px; border-radius: 50%; background: rgba(255, 255, 255, ${on ? 0.9 : 0.35})"></span>`;
  const body = `<div role="img" aria-label="An iPhone Home Screen with the Piano Tutor icon in the second row" style="width: 390px; height: 844px; box-sizing: border-box; background: ${WALL}; color: #FFFFFF; ${UI}; display: flex; flex-direction: column">
<div style="height: 50px; flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; padding: 6px 30px 0 36px; font-size: 16px; font-weight: 600"><span>9:41</span><span style="position: relative; width: 25px; height: 12px; box-sizing: border-box; border: 1.2px solid #FFFFFF; border-radius: 4px"><span style="position: absolute; left: 1.5px; top: 1.5px; right: 5px; bottom: 1.5px; border-radius: 2px; background: #FFFFFF"></span></span></div>
<div style="display: grid; grid-template-columns: repeat(4, 60px); justify-content: space-between; row-gap: 26px; padding: 22px 27px 0">
${cells}
</div>
<div style="margin-top: auto; display: flex; justify-content: center; gap: 7px; padding-bottom: 16px">${dot(true)}${dot(false)}${dot(false)}</div>
<div style="margin: 0 12px 14px; height: 92px; flex-shrink: 0; border-radius: 30px; background: rgba(255, 255, 255, 0.14); display: flex; align-items: center; justify-content: space-between; padding: 0 16px">${dock}</div>
</div>`;
  return page({ title: 'Home Screen', body });
}

// ---------- 18 Launch screen ----------
function launchBoard() {
  const body = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: ${COBALT}; color: #FFFFFF; ${UI}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding-bottom: 60px">
<svg width="200" height="200" viewBox="0 0 100 100" role="img" aria-label="Middle C: a quarter note on its ledger line" style="display: block">${MARK}</svg>
<h1 style="margin: 0; ${disp(38)}">Piano Tutor</h1>
</div>`;
  return page({ title: 'Launch screen', body });
}

// ---------- 19 App icon ----------
const ICON_SIZE = [860, 480];
function iconBoard() {
  const size = (px, text, color) => `<div style="display: flex; flex-direction: column; align-items: center; gap: 8px">${appIcon(px)}<span style="font-size: 12px; color: ${color}; white-space: nowrap">${text}</span></div>`;
  const panel = (bg, color, name, edge) => `<div style="padding: 14px 20px 16px; border-radius: 16px; background: ${bg}; border: 1px solid ${edge}; display: flex; flex-direction: column; gap: 12px"><div style="${EYEBROW}; color: ${color}">${name}</div><div style="display: flex; align-items: flex-end; gap: 32px">${size(60, 'Home Screen, 60 pt', color)}${size(40, 'Spotlight, 40 pt', color)}${size(29, 'Settings, 29 pt', color)}</div></div>`;
  const body = `<div style="width: ${ICON_SIZE[0]}px; height: ${ICON_SIZE[1]}px; box-sizing: border-box; background: ${GROUND}; color: ${NAVY}; ${UI}; display: flex; align-items: center; gap: 44px; padding: 40px">
<div style="display: flex; flex-direction: column; align-items: center; gap: 14px; flex-shrink: 0">${appIcon(280)}<span style="font-size: 12px; color: ${MUTED}">Master artwork, 1024 px square</span></div>
<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 16px">
${panel('#FFFFFF', MUTED, 'On a light wallpaper', LINE)}
${panel(WALL, ON_DARK, 'On a dark wallpaper', WALL)}
<div style="display: flex; align-items: center; gap: 12px"><div style="height: 36px; box-sizing: border-box; display: flex; align-items: center; gap: 8px; padding: 0 16px 0 12px; background: #FFFFFF; border: 1px solid ${LINE}; border-radius: 10px 10px 0 0; font-size: 13px">${appIcon(16)}<span>Piano Tutor</span></div><span style="font-size: 12px; color: ${MUTED}">Browser tab, 16 px</span></div>
</div>
</div>`;
  return page({ title: 'App icon', body, preview: { width: ICON_SIZE[0], height: ICON_SIZE[1] } });
}

// ---------- 20 to 27: the newer screens on a wide screen ----------
const wideHead = (title, back) => `<div style="display: flex; align-items: center; gap: 12px; min-height: 44px">
${iconLink(back[0], back[1], I.back)}
<h1 style="margin: 0; ${disp(28)}">${title}</h1>
</div>`;
const WORDMARK = `<div style="display: flex; align-items: center; min-height: 44px"><div style="${disp(28)}">Piano Tutor</div></div>`;
const COLUMNS = 'display: flex; flex-wrap: wrap; align-items: flex-start; gap: 24px';
const HERO = 'padding: 24px; display: flex; flex-wrap: wrap; align-items: center; gap: 16px 24px; border-radius: 20px';

// ---------- 20 Wide: first launch ----------
function wideWelcomeBoard() {
  const W = 520, H = 364;
  const st = grandStaff({ S: 18, xBar: 50, xEnd: 500, yTop: 56, width: W, height: H, scale: true, label: 'Grand staff showing the three starting notes: middle C on both staves, treble G and bass F' });
  const cols = [
    { x: 232, d: 0, bass: false, text: 'C' }, { x: 232, d: 0, bass: true, text: 'C' },
    { x: 384, d: 4, bass: false, text: 'G' }, { x: 384, d: -4, bass: true, text: 'F' },
  ];
  let inner = '';
  for (const c of cols) if (c.d !== 0) inner += `<rect x="${st.xBar}" y="${r(st.y(c.d, c.bass) - 5)}" width="${c.x - 29 - st.xBar}" height="10" style="fill: ${SUN}; fill-opacity: 0.45"></rect>`;
  for (const c of cols) inner += `<circle cx="${c.x}" cy="${r(st.y(c.d, c.bass))}" r="29" style="fill: ${SUN}; fill-opacity: 0.45"></circle>`;
  for (const c of cols) inner += note(st, { ...c, color: ACCENT }) + label(c.x + 46, st.y(c.d, c.bass) + 7, c.text, { color: ACCENT, size: 19, weight: 700, halo: true });
  const names = ['middle C, written below the treble staff', 'middle C, written above the bass staff', 'treble G', 'bass F'];
  const handlers = ['playC4', 'playC4', 'playG4', 'playF3'];
  // The staff shrinks with its card, so the tap targets are placed in percentages of it.
  const pc = (v, of) => `${r((v / of) * 100)}%`;
  const buttons = cols.map((c, i) => `<button onClick="{{ ${handlers[i]} }}" aria-label="Play ${names[i]}" style="position: absolute; left: ${pc(c.x - 30, W)}; top: ${pc(st.y(c.d, c.bass) - 30, H)}; width: ${pc(60, W)}; height: ${pc(60, H)}; padding: 0; background: transparent; border: 0; border-radius: 50%; cursor: pointer"></button>`).join('\n');
  const fact = (head, text) => `<div style="display: flex; gap: 12px; align-items: baseline"><span style="width: 84px; flex-shrink: 0; font-size: 14px; font-weight: 700; color: ${SUN}">${head}</span><span style="font-size: 15px; line-height: 1.4">${text}</span></div>`;
  const body = wideRoot(`${WORDMARK}
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 32px 56px; padding: 28px 0 24px">
<div style="flex: 1 1 400px; min-width: 0; display: flex; flex-direction: column; gap: 14px">
<div style="${EYEBROW}; color: ${SUN}">A typing tutor for the staff</div>
<h1 style="margin: 0; ${DISPLAY}; font-size: clamp(34px, 5vw, 52px); font-weight: 800; line-height: 1.1">Read notes as fast as you type</h1>
<div style="max-width: 30em; font-size: 17px; line-height: 1.45; color: ${ON_COBALT}">Real tunes move across the staff and you type each note's letter. You start with three notes.</div>
<div style="display: flex; flex-direction: column; gap: 8px; padding: 6px 0">
${fact('Middle C', 'On its own short line, between the two staves.')}
${fact('Treble G', 'The treble clef curls round the G line.')}
${fact('Bass F', 'The two dots of the bass clef sit either side of the F line.')}
</div>
${sunny('WidePractice.dc.html', 'Start lesson 1', 'align-self: flex-start; padding: 0 32px')}
<div style="font-size: 13px; color: ${ON_COBALT}">No account. Your progress is saved in this browser.</div>
</div>
<div style="flex: 1 1 380px; min-width: 0; max-width: 520px; display: flex; flex-direction: column; gap: 10px">
<div style="position: relative; background: #FFFFFF; border-radius: 16px; overflow: hidden">
${st.wrap(inner)}
${buttons}
</div>
<div style="font-size: 13px; color: ${ON_COBALT}; text-align: center">Click a note to hear it.</div>
</div>
</div>`, '', COBALT);
  const logic = String.raw`class Component extends DCLogic {
${TONE}
componentWillUnmount() {
if (this.audio) { try { this.audio.close(); } catch (e) {} }
}
renderVals() {
return {
playC4: () => this.tone(60),
playG4: () => this.tone(67),
playF3: () => this.tone(53),
};
}
}`;
  return page({ title: 'First launch on a wide screen', body, logic, preview: { width: 1280, height: WIDE_H.welcome } });
}

// ---------- 23 Wide: lesson complete ----------
function wideLessonDoneBoard() {
  const body = wideRoot(`${WORDMARK}
<div style="padding: 28px; display: flex; flex-direction: column; gap: 6px; background: ${SUN}; color: ${NAVY}; border-radius: 20px">
<div style="display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 16px"><h1 style="margin: 0; ${EYEBROW}">Lesson 3 complete</h1><span style="font-size: 13px; font-weight: 600">3 of 10 lessons</span></div>
<div style="${DISPLAY}; font-size: clamp(42px, 5.5vw, 64px); font-weight: 900; line-height: 1.1">Inner lines</div>
<div style="max-width: 34em; font-size: 16px; line-height: 1.4">Treble E and bass A are now instant. That makes seven notes you read in under a second.</div>
</div>
<div style="${COLUMNS}">
<div style="flex: 1 1 340px; min-width: 0; display: flex; flex-direction: column; gap: 12px">
<h2 style="margin: 4px 0 0; ${EYEBROW}; color: ${MUTED}">Tunes you uncovered</h2>
${tuneList(TUNES_3, 'WidePractice.dc.html')}
<a href="WideHome.dc.html" style="${BTN}; align-self: flex-start; padding: 0 24px; background: #FFFFFF; color: ${COBALT}; border: 1.5px solid ${COBALT}">Lessons and progress</a>
</div>
<div style="flex: 999 1 520px; min-width: 0; ${HERO}; background: ${COBALT}; color: #FFFFFF">
<div style="flex: 1 1 240px; min-width: 0; display: flex; flex-direction: column; gap: 8px">
<div style="${EYEBROW}; color: ${SUN}">Unlocked · lesson 4 of 10</div>
<h2 style="margin: 0; ${disp(34)}">${LESSONS[3][0]}</h2>
<div style="font-size: 15px; line-height: 1.4; color: ${ON_COBALT}">Adds treble F and bass G. Four new tunes, names hidden until you play them.</div>
${sunny('WidePractice.dc.html', 'Start lesson 4', 'align-self: flex-start; margin-top: 6px; padding: 0 28px')}
</div>
<div style="position: relative; width: 272px; height: 172px; flex-shrink: 0; background: #FFFFFF; border-radius: 12px; overflow: hidden">${pairPreview()}</div>
</div>
</div>`);
  return page({ title: 'Lesson complete on a wide screen', body, preview: { width: 1280, height: WIDE_H.lessonDone } });
}

// ---------- 24 Wide: trouble notes ----------
function wideTroubleBoard() {
  const body = wideRoot(`${wideHead('Trouble notes', ['WideHome.dc.html', 'Back to lessons and progress'])}
<div style="${COLUMNS}">
<div style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 16px">
<div style="${HERO}; background: ${COBALT}; color: #FFFFFF">
<div style="flex: 1 1 260px; min-width: 0; display: flex; flex-direction: column; gap: 8px">
<div style="${EYEBROW}; color: ${SUN}">Every answer is logged</div>
<h2 style="margin: 0; ${disp(34)}">Three notes cost you the most time</h2>
<div style="font-size: 15px; line-height: 1.4; color: ${ON_COBALT}">So they come back most often: in the warm-up, in the tunes picked next, and in this drill.</div>
${sunny('WideTroubleDrill.dc.html', 'Start a 2-minute drill', 'align-self: flex-start; margin-top: 6px; padding: 0 28px')}
</div>
<div style="flex: 0 1 358px; min-width: 0; background: #FFFFFF; border-radius: 12px; overflow: hidden">${troubleStaff(true)}</div>
</div>
${card(TROUBLE_LIST, 'padding: 3px 16px')}
</div>
<div style="flex: 1 1 380px; min-width: 0; display: flex; flex-direction: column; gap: 16px">
${card(`<h2 style="margin: 0; ${disp(18)}">Average time to read a note</h2>
${SPLIT_ROWS}`, 'padding: 14px 16px; display: flex; flex-direction: column; gap: 10px')}
${card(`<h2 style="margin: 0; ${disp(18)}">What the app does about it</h2>
${bullets(['These notes open each day\'s warm-up.', 'The next tune is the one that holds most of them.', 'The next lesson waits until every note is under a second.'])}
${meter(67, '6 of 9 notes under 1 s')}`, 'padding: 14px 16px; display: flex; flex-direction: column; gap: 10px')}
</div>
</div>`);
  return page({ title: 'Trouble notes on a wide screen', body, preview: { width: 1280, height: WIDE_H.trouble } });
}

// ---------- 26 Wide: drill result ----------
function wideDrillResultBoard() {
  const body = wideRoot(`${wideHead('Trouble notes', ['WideTrouble.dc.html', 'Back to trouble notes'])}
<div style="${HERO}; justify-content: space-between; background: ${COBALT}; color: #FFFFFF">
<div style="min-width: 0; display: flex; flex-direction: column; gap: 8px">
<div style="${EYEBROW}; color: ${SUN}">Drill complete</div>
<h2 style="margin: 0; ${disp(34)}">Two notes are off the list</h2>
<div style="display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 24px">${bigCount(27, 'of 29 right')}${bigCount(41, 'a minute')}</div>
</div>
<div style="display: flex; flex-wrap: wrap; gap: 8px">
<a href="WideTroubleDrill.dc.html" style="${BTN}; padding: 0 24px; color: #FFFFFF; border: 1.5px solid rgba(255, 255, 255, 0.65)">Drill again</a>
${sunny('WideHome.dc.html', 'Lessons and progress', 'padding: 0 24px')}
</div>
</div>
<div style="${COLUMNS}">
<div style="flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column">
${card(beforeAfterCard(`<h2 style="margin: 0; ${disp(18)}">Before and after</h2>`), 'padding: 16px; display: flex; flex-direction: column; gap: 14px')}
</div>
<div style="flex: 1 1 380px; min-width: 0; display: flex; flex-direction: column">
${card(`<h2 style="margin: 0; ${disp(18)}">What changes now</h2>
${bullets(AFTER_DRILL)}
${meter(89, '8 of 9 notes under 1 s')}`, 'padding: 16px; display: flex; flex-direction: column; gap: 10px')}
</div>
</div>`);
  return page({ title: 'Drill result on a wide screen', body, preview: { width: 1280, height: WIDE_H.drillResult } });
}

// ---------- 27 Wide: in its own window ----------
const WINDOW_SIZE = [1280, 800];
function wideWindowBoard() {
  const blank = '<div style="width: 52px; height: 52px; border-radius: 11.6px; background: rgba(255, 255, 255, 0.2)"></div>';
  const ours = `<div style="position: relative">${appIcon(52)}<span style="position: absolute; left: 50%; bottom: -9px; width: 5px; height: 5px; margin-left: -2.5px; border-radius: 50%; background: #FFFFFF"></span></div>`;
  const dot = '<span style="width: 12px; height: 12px; border-radius: 50%; background: rgba(255, 255, 255, 0.4)"></span>';
  const body = `<div role="img" aria-label="A computer desktop with Piano Tutor open in its own window and its icon in the Dock" style="position: relative; width: ${WINDOW_SIZE[0]}px; height: ${WINDOW_SIZE[1]}px; box-sizing: border-box; overflow: hidden; background: ${WALL}; color: #FFFFFF; ${UI}">
<div style="position: absolute; left: 150px; top: 48px; width: 980px; height: 620px; display: flex; flex-direction: column; border-radius: 12px; overflow: hidden; background: ${COBALT}; box-shadow: 0 24px 70px rgba(0, 0, 0, 0.5)">
<div style="height: 40px; flex-shrink: 0; display: flex; align-items: center; padding: 0 14px; background: ${NAVY}"><span style="width: 60px; display: flex; gap: 8px">${dot}${dot}${dot}</span><span style="flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 13px; font-weight: 600">${appIcon(16)}Piano Tutor</span><span style="width: 60px"></span></div>
<div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding-bottom: 36px">
<svg width="200" height="200" viewBox="0 0 100 100" aria-hidden="true" style="display: block">${MARK}</svg>
<div style="${disp(44)}">Piano Tutor</div>
</div>
</div>
<div style="position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); height: 76px; display: flex; align-items: center; gap: 14px; padding: 0 14px; border-radius: 22px; background: rgba(255, 255, 255, 0.14)">${blank}${blank}${blank}${ours}${blank}${blank}</div>
</div>`;
  return page({ title: 'In its own window', body, preview: { width: WINDOW_SIZE[0], height: WINDOW_SIZE[1] } });
}

const boards = {
  'Main.dc.html': mainBoard(), 'Home.dc.html': homeBoard(), 'NewNotes.dc.html': newNotesBoard(),
  'Results.dc.html': resultsBoard(), 'Tunes.dc.html': tunesBoard(), 'Progress.dc.html': progressBoard(), 'Options.dc.html': optionsBoard(),
  'WideHome.dc.html': wideHomeBoard(), 'WidePractice.dc.html': widePracticeBoard(),
  'Welcome.dc.html': welcomeBoard(),
  'Miss.dc.html': mainBoard({ title: 'Practice: a wrong answer', fixed: 1, preset: 'miss' }),
  'Reveal.dc.html': mainBoard({ title: 'Practice: the tune revealed', fixed: 1, preset: 'reveal' }),
  'LessonDone.dc.html': lessonDoneBoard(), 'Trouble.dc.html': troubleBoard(),
  'TroubleDrill.dc.html': mainBoard({ title: 'Trouble notes drill', back: 'Trouble.dc.html', backLabel: 'Back to trouble notes', results: 'DrillResult.dc.html', fixed: 6 }),
  'DrillResult.dc.html': drillResultBoard(), 'HomeScreen.dc.html': homeScreenBoard(), 'Launch.dc.html': launchBoard(), 'Icon.dc.html': iconBoard(),
  'WideWelcome.dc.html': wideWelcomeBoard(),
  'WideMiss.dc.html': widePracticeBoard({ title: 'A wrong answer on a wide screen', fixed: 1, preset: 'miss' }),
  'WideReveal.dc.html': widePracticeBoard({ title: 'The tune revealed on a wide screen', fixed: 1, preset: 'reveal' }),
  'WideLessonDone.dc.html': wideLessonDoneBoard(), 'WideTrouble.dc.html': wideTroubleBoard(),
  'WideTroubleDrill.dc.html': widePracticeBoard({ title: 'Trouble notes drill on a wide screen', back: 'WideTrouble.dc.html', backLabel: 'Back to trouble notes', done: ['WideDrillResult.dc.html', 'See results'], fixed: 6 }),
  'WideDrillResult.dc.html': wideDrillResultBoard(), 'WideWindow.dc.html': wideWindowBoard(),
};
// Boards that are not phone screens or fluid pages, with their fixed size.
const SIZES = { 'Icon.dc.html': ICON_SIZE, 'WideWindow.dc.html': WINDOW_SIZE };
for (const [name, html] of Object.entries(boards)) writeFileSync(`${PROJ}/${name}`, html);

// ---------- the canvas index: where each board and note sits ----------
const at = (x, y, title, extra = {}) => ({ x, y, w: 390, h: 844, title, ...extra });
const frame = (x, title, extra = {}) => at(x, 0, title, extra);
const live = { is_interactive: true };
// Rows keep the rhythm of the first one: notes 80 under the boards, the next heading 636 under the notes, boards 300 under a heading.
const WIDE_Y = 1860, WIDE_NOTE_Y = WIDE_Y + Math.max(WIDE_H.home, WIDE_H.practice) + 80;
const ROW3_Y = WIDE_NOTE_Y + 936, ROW3_NOTE_Y = ROW3_Y + 924, TROUBLE_X = 1960;
const ROW4_Y = ROW3_NOTE_Y + 936, ROW4_NOTE_Y = ROW4_Y + 924;
// Two rows of wide pages, four across, for the screens of rows three and four.
const ROW5_Y = ROW4_NOTE_Y + 936, ROW5_NOTE_Y = ROW5_Y + Math.max(WIDE_H.welcome, WIDE_H.practice, WIDE_H.lessonDone) + 80;
const ROW6_Y = ROW5_NOTE_Y + 936, ROW6_NOTE_Y = ROW6_Y + Math.max(WIDE_H.trouble, WIDE_H.practice, WIDE_H.drillResult, WINDOW_SIZE[1]) + 80;
const WX = (i) => i * 1360;
const page4 = (i, y, h, title) => ({ x: WX(i), y, w: 1280, h, title, expand: 'fill', is_interactive: true });
const allBoards = {
  'Main.dc.html': frame(940, '3 Practice', live),
  'Home.dc.html': frame(0, '1 Lessons', live),
  'NewNotes.dc.html': frame(470, '2 New notes', live),
  'Results.dc.html': frame(1410, '4 Results', live),
  'Progress.dc.html': frame(1880, '5 Progress', live),
  'Options.dc.html': frame(2350, '6 Options'),
  'Tunes.dc.html': frame(2820, '7 Tunes', live),
  'WideHome.dc.html': { x: 0, y: WIDE_Y, w: 1280, h: WIDE_H.home, title: '8 Wide: lessons, tunes and progress', expand: 'fill', is_interactive: true },
  'WidePractice.dc.html': { x: 1360, y: WIDE_Y, w: 1280, h: WIDE_H.practice, title: '9 Wide: practice', expand: 'fill', is_interactive: true },
  'Welcome.dc.html': at(0, ROW3_Y, '10 First launch', live),
  'Miss.dc.html': at(470, ROW3_Y, '11 A wrong answer', live),
  'Reveal.dc.html': at(940, ROW3_Y, '12 The reveal', live),
  'LessonDone.dc.html': at(1410, ROW3_Y, '13 Lesson complete', live),
  'Trouble.dc.html': at(TROUBLE_X, ROW3_Y, '14 Trouble notes', live),
  'TroubleDrill.dc.html': at(TROUBLE_X + 470, ROW3_Y, '15 Trouble drill', live),
  'DrillResult.dc.html': at(TROUBLE_X + 940, ROW3_Y, '16 Drill result', live),
  'HomeScreen.dc.html': at(0, ROW4_Y, '17 Home Screen'),
  'Launch.dc.html': at(470, ROW4_Y, '18 Launch screen'),
  'Icon.dc.html': { x: 940, y: ROW4_Y, w: ICON_SIZE[0], h: ICON_SIZE[1], title: '19 App icon' },
  'WideWelcome.dc.html': page4(0, ROW5_Y, WIDE_H.welcome, '20 Wide: first launch'),
  'WideMiss.dc.html': page4(1, ROW5_Y, WIDE_H.practice, '21 Wide: a wrong answer'),
  'WideReveal.dc.html': page4(2, ROW5_Y, WIDE_H.practice, '22 Wide: the reveal'),
  'WideLessonDone.dc.html': page4(3, ROW5_Y, WIDE_H.lessonDone, '23 Wide: lesson complete'),
  'WideTrouble.dc.html': page4(0, ROW6_Y, WIDE_H.trouble, '24 Wide: trouble notes'),
  'WideTroubleDrill.dc.html': page4(1, ROW6_Y, WIDE_H.practice, '25 Wide: trouble drill'),
  'WideDrillResult.dc.html': page4(2, ROW6_Y, WIDE_H.drillResult, '26 Wide: drill result'),
  'WideWindow.dc.html': { x: WX(3), y: ROW6_Y, w: WINDOW_SIZE[0], h: WINDOW_SIZE[1], title: '27 Wide: in its own window' },
};
const notes = {
  title: { x: 0, y: -300, text: 'Piano Tutor: a typing tutor for notes', kind: 'title1', maxW: 3210 },
  n1: { x: 0, y: 924, w: 390, text: 'Ten lessons. Lesson 1 is the three notes you already know. Lessons 2 to 4 fill in the steps between middle C and your clef notes, then the lessons work outward. That order lets real tunes start at lesson 3. A locked lesson does not name its notes. The warm-up row names the notes the app is bringing back today.' },
  n2: { x: 470, y: 924, w: 390, text: 'Each lesson opens on its new pair, shown against the notes you already know. Press Play and tap a note to hear its real pitch. This is the one place the answers are spelled out.' },
  n3: { x: 940, y: 924, w: 390, text: 'The typing line plays real tunes: public-domain melodies, one note at a time, with bar lines and note lengths as written. Press Play and tap the keys. A new tune keeps its name until the last note. The third counter is your run of right answers, and ten in a row turns it sunflower. Tweaks switches the tune.' },
  n4: { x: 1410, y: 924, w: 390, text: 'Finishing reveals the tune. Speed is still the score: a note counts as learned when it is right in under a second. The slowest note leads to your trouble notes. The numbers here are sample values.' },
  n8: { x: 2820, y: 924, w: 390, text: 'The collection. Every tune is in the public domain, has no chords, and uses nothing shorter than a quarter note. A tune appears once its notes are unlocked, so each lesson adds tunes that use its new pair.' },
  n4b: { x: 1880, y: 924, w: 390, text: 'Progress is drawn on the staff itself: all 21 notes in mirror pairs, coloured by how fast you read each one. The last row opens your trouble notes.' },
  n5: { x: 2350, y: 924, w: 390, text: 'Hints fade. Lessons 1 and 2 explain every answer. After that only a miss is explained, and tune names stay hidden until played. Both can be changed here. Progress lives in the browser, so the last row backs it up to a file.' },
  title2: { x: 0, y: 1560, text: 'The same web app on a wide screen', kind: 'title1', maxW: 2640 },
  n6: { x: 0, y: WIDE_NOTE_Y, w: 520, text: 'One web app, not a phone app. On a laptop or iPad the Lessons, Tunes and Progress tabs share one page, and the lesson card previews its new notes. Narrow the window and the columns stack, as on the phone.' },
  n7: { x: 1360, y: WIDE_NOTE_Y, w: 520, text: 'On a wide screen a line holds up to twelve notes, in whole bars, so your eyes can run ahead of your fingers. Press Play, click the typing box, then type A to G on your keyboard, or tap the keys. The real app will take key presses without the click.' },
  title3: { x: 0, y: ROW3_Y - 300, text: 'The moments in between', kind: 'title1', maxW: 1800 },
  n10: { x: 0, y: ROW3_NOTE_Y, w: 390, text: 'First launch. No account and no setup. Lesson 1 is three notes most people already know, and the clefs themselves point at two of them. Progress is saved in the browser on this device.' },
  n11: { x: 470, y: ROW3_NOTE_Y, w: 390, text: 'A miss, frozen. The note turns red, the answer is spelled out, and the run drops to zero. When the wrong letter is how that position reads on the other staff, the app says so. Press Play to carry on from here.' },
  n12: { x: 940, y: ROW3_NOTE_Y, w: 390, text: 'The last note of a new tune, frozen. The name appears in sunflower and the tune can be heard back. A run of ten or more has turned the counter into a sunflower tile.' },
  n13: { x: 1410, y: ROW3_NOTE_Y, w: 390, text: 'A lesson ends when its tunes are played and every note is right in under a second. The tunes you uncovered are listed by name, and the next pair is introduced.' },
  title4: { x: TROUBLE_X, y: ROW3_Y - 300, text: 'Trouble notes: how the app adapts', kind: 'title1', maxW: 1330 },
  n14: { x: TROUBLE_X, y: ROW3_NOTE_Y, w: 390, text: 'The app logs every answer: which note, how long it took, and which letter you typed instead. The three slowest unlocked notes are listed with the pattern behind each one. The numbers here are sample values.' },
  n15: { x: TROUBLE_X + 470, y: ROW3_NOTE_Y, w: 390, text: 'A two-minute drill made of bars from tunes you have already played, chosen because they hold your trouble notes: 15 of these 29 notes are the three on the list. Press Play to try it.' },
  n16: { x: TROUBLE_X + 940, y: ROW3_NOTE_Y, w: 390, text: 'Before and after for each trouble note. A note leaves the list once it is right in under a second. Whatever stays opens the next warm-up, decides which tune comes next, and holds the next lesson back.' },
  title5: { x: 0, y: ROW4_Y - 300, text: 'On the Home Screen', kind: 'title1', maxW: 1800 },
  n17: { x: 0, y: ROW4_NOTE_Y, w: 390, text: 'The app is a static site, so it is added to the Home Screen from the Share menu in Safari. From there it opens full screen, without browser bars, and keeps working offline.' },
  n18: { x: 470, y: ROW4_NOTE_Y, w: 390, text: 'What shows between tapping the icon and the Lessons screen.' },
  title6: { x: 0, y: ROW5_Y - 300, text: 'The moments in between, on a wide screen', kind: 'title1', maxW: 5360 },
  n20: { x: WX(0), y: ROW5_NOTE_Y, w: 520, text: 'First launch in a wide window: the pitch on the left, the three starting notes on the right. Narrow the window and the staff drops under the text, as on the phone.' },
  n21: { x: WX(1), y: ROW5_NOTE_Y, w: 520, text: 'The same miss, frozen, with the whole line in view. The explanation sits under the typing box. Press Play to carry on with the keyboard.' },
  n22: { x: WX(2), y: ROW5_NOTE_Y, w: 520, text: 'The reveal in a wide window: the title in the header turns sunflower and takes the name of the tune.' },
  n23: { x: WX(3), y: ROW5_NOTE_Y, w: 520, text: 'Lesson complete: the finished lesson across the top, the tunes it uncovered on the left and the next pair on the right.' },
  title7: { x: 0, y: ROW6_Y - 300, text: 'Trouble notes on a wide screen', kind: 'title1', maxW: 4000 },
  n24: { x: WX(0), y: ROW6_NOTE_Y, w: 520, text: 'Trouble notes on one page: the three notes and their patterns on the left, the treble and bass comparison and what the app does about it on the right. The wide Lessons page links here.' },
  n25: { x: WX(1), y: ROW6_NOTE_Y, w: 520, text: 'The trouble drill at full width, up to twelve notes to a line. Press Play, click the typing box and type A to G.' },
  n26: { x: WX(2), y: ROW6_NOTE_Y, w: 520, text: 'The result of the drill: before and after for each note, beside what changes next.' },
  title8: { x: WX(3), y: ROW6_Y - 300, text: 'In its own window', kind: 'title1', maxW: 1280 },
  n27: { x: WX(3), y: ROW6_NOTE_Y, w: 520, text: 'The wide counterpart of the Home Screen and launch screens. Added from the browser, the app gets its own window with no address bar and an icon in the Dock or taskbar.' },
  n19: { x: 940, y: ROW4_Y + ICON_SIZE[1] + 80, w: 520, text: 'The icon is middle C: a quarter note on its ledger line, the one note the whole staff is measured from. Shown at the sizes iOS uses, on light and dark wallpapers, and as a browser tab icon.' },
};
const ORDER = [
  'Main.dc.html', 'Home.dc.html', 'NewNotes.dc.html', 'Results.dc.html', 'Progress.dc.html', 'Options.dc.html', 'WideHome.dc.html', 'WidePractice.dc.html', 'Tunes.dc.html',
  'Welcome.dc.html', 'Miss.dc.html', 'Reveal.dc.html', 'LessonDone.dc.html', 'Trouble.dc.html', 'TroubleDrill.dc.html', 'DrillResult.dc.html', 'HomeScreen.dc.html', 'Launch.dc.html', 'Icon.dc.html',
  'WideWelcome.dc.html', 'WideMiss.dc.html', 'WideReveal.dc.html', 'WideLessonDone.dc.html', 'WideTrouble.dc.html', 'WideTroubleDrill.dc.html', 'WideDrillResult.dc.html', 'WideWindow.dc.html',
];
const index = {
  v: 3, createdOnFiles: { v: 1, at: '2026-12-06T01:55:25Z' }, title: 'Note reading tutor wireframes', launch: { view: 'canvas' }, pages: [],
  boards: Object.fromEntries(ORDER.map((n) => [n, allBoards[n]])), order: ORDER, notes, designSystems: [],
};
writeFileSync(`${PROJ}/canvas.json`, JSON.stringify(index));

// ---------- local preview (a small stand-in for the canvas runtime) ----------
const shim = String.raw`
class DCLogic { constructor(p){ this.props=p||{}; this.state=null; } setState(p){ this.state=Object.assign({},this.state,typeof p==='function'?p(this.state,this.props):p); this._render(); } forceUpdate(){ this._render(); } }
const doc=new DOMParser().parseFromString(SRC,'text/html');
const xdc=doc.querySelector('x-dc');
const helmet=xdc.querySelector('helmet');
[...helmet.children].forEach(n=>document.head.appendChild(document.importNode(n,true)));
helmet.remove();
const scr=doc.querySelector('script[data-dc-script]');
const def=JSON.parse(scr.getAttribute('data-props')||'{}'),props={};
for(const k in def){ if(k[0]!=='$'&&def[k].default!==undefined) props[k]=def[k].default; }
const tm=location.hash.match(/-t(\d)/); if(tm&&def.tune) props.tune=def.tune.options[+tm[1]-1];
const Component=new Function('DCLogic',scr.textContent+'\nreturn Component;')(DCLogic);
const inst=new Component(props);
function lookup(scope,path){ path=path.trim(); if(path==='true')return true; if(path==='false')return false; let v=scope; for(const p of path.split('.')){ if(v==null)return undefined; v=v[p]; } return v; }
function interp(str,scope){ const m=str.match(/^\s*\{\{([^}]+)\}\}\s*$/); if(m)return lookup(scope,m[1]); return str.replace(/\{\{([^}]+)\}\}/g,(_,p)=>{ const v=lookup(scope,p); return v==null?'':v; }); }
function build(node,scope,out){
  if(node.nodeType===3){ out.appendChild(document.createTextNode(String(interp(node.nodeValue,scope)??''))); return; }
  if(node.nodeType!==1)return;
  const tag=node.localName;
  if(tag==='sc-if'){ if(interp(node.getAttribute('value'),scope)) for(const c of node.childNodes) build(c,scope,out); return; }
  if(tag==='sc-for'){ (interp(node.getAttribute('list'),scope)||[]).forEach((item,i)=>{ const s=Object.create(scope); s[node.getAttribute('as')]=item; s.$index=i; for(const c of node.childNodes) build(c,s,out); }); return; }
  const el=document.createElementNS(node.namespaceURI,node.localName);
  for(const a of node.attributes){ const v=interp(a.value,scope); if(a.name==='ref'){ if(typeof v==='function') refs.push([v,el]); } else if(/^on[a-z]+$/.test(a.name)&&typeof v==='function') el.addEventListener(a.name.slice(2),(ev)=>{ if(!rebuilding) v(ev); }); else if(v!==undefined&&v!==null) el.setAttribute(a.name,String(v)); }
  for(const c of node.childNodes) build(c,scope,el);
  out.appendChild(el);
}
let rebuilding=false, refs=[];
const qw=new URLSearchParams(location.search).get('w'); if(qw) document.getElementById('mount').style.width=qw+'px';
inst._render=function(){
  const m=document.getElementById('mount'); let path=null; const ae=document.activeElement;
  if(ae&&ae!==m&&m.contains(ae)){ path=[]; let n=ae; while(n!==m){ path.unshift([...n.parentNode.children].indexOf(n)); n=n.parentNode; } }
  rebuilding=true; refs=[];
  const vals=inst.renderVals(); m.textContent=''; for(const c of xdc.childNodes) build(c,vals,m);
  if(path){ let n=m; for(const i of path){ n=n&&n.children[i]; } if(n&&n.focus) n.focus(); }
  rebuilding=false;
  const list=refs; list.forEach(([f,el])=>f(el));
};
inst._render();
window.__inst=inst;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const btn=(t)=>[...document.querySelectorAll('#mount button')].find(b=>b.textContent.trim()===t);
const report=(extra)=>{
  const g=inst.g, m=document.getElementById('mount');
  const log=document.createElement('pre'); log.id='log'; log.style.cssText=WIDE?'position:fixed;left:8px;bottom:8px;margin:0;padding:6px;background:#fffbe6;font-size:11px;white-space:pre-wrap;max-width:1100px':'position:fixed;left:400px;top:0;margin:0;font-size:11px;white-space:pre-wrap;width:340px';
  log.textContent=JSON.stringify(Object.assign({tune:g.t.title,total:g.notes.length,done:g.done,right:g.right,over:g.over,playing:g.playing,play:g.play,pos:g.pos,msg:g.msg,line:g.line.map(x=>inst.letter(x.d)+(x.bass?'b':'t')+(x.len>1?x.len:'')+(x.end?'|':'')).join(' '),head:[...m.querySelectorAll('h1')].map(e=>e.textContent).join('/'),stats:[...m.querySelectorAll('[style*="tabular-nums"]')].map(e=>e.textContent).join(' | '),perLine:g.n,boxW:inst.boxW},extra||{}));
  document.body.appendChild(log);
};
(async()=>{
  const h=location.hash; if(!h.includes('play')&&!h.includes('wkeys'))return;
  const keysMode=h.includes('wkeys'), full=h.includes('full'), m=document.getElementById('mount');
  await sleep(500);
  if(keysMode) m.querySelector('input').focus();
  const sizes=[], how=[]; let i=0, guard=0;
  while(i<(full?500:5)&&guard++<4000){
    const g=inst.g; if(g.over)break;
    if(g.wait){ await sleep(60); continue; }
    const note=g.line[g.idx], right=inst.letter(note.d);
    const k=(h.includes('miss')&&i===1)?(right==='D'?'E':'D'):right;
    if(g.idx===0) sizes.push(g.line.length);
    if(!keysMode||(!full&&i===3)){ btn(k).click(); how.push('click'); }
    else { const t=(document.activeElement&&m.contains(document.activeElement))?document.activeElement:null; how.push(t?t.tagName.toLowerCase():'none'); (t||document.body).dispatchEvent(new KeyboardEvent('keydown',{key:k.toLowerCase(),bubbles:true,cancelable:true})); }
    i++;
    await sleep(140);
  }
  const hm=h.match(/hear(\d+)/);
  if(hm){ await sleep(300); const b=btn('Hear it back'); if(b){ b.click(); await sleep(+hm[1]); } }
  report({lines:sizes.join(','),how:full?how.length+' presses, '+[...new Set(how)].join('+'):how.join(',')});
})();
setTimeout(()=>{ const m=document.getElementById('mount'), rt=m.firstElementChild; if(!rt||!rt.firstElementChild)return; const cs=getComputedStyle(rt), top=rt.getBoundingClientRect().top; document.documentElement.setAttribute('data-natural-h', String(Math.ceil(rt.firstElementChild.getBoundingClientRect().height+parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom)))); document.documentElement.setAttribute('data-content-bottom', String(Math.ceil(Math.max(...[...rt.children].map(c=>c.getBoundingClientRect().bottom))-top))); document.documentElement.setAttribute('data-per-line', inst.g?String(inst.g.n)+'@'+String(inst.boxW):''); const slack=(el)=>{ if(!el)return ''; const c2=getComputedStyle(el), kids=[...el.children]; return Math.round(el.clientHeight-parseFloat(c2.paddingTop)-parseFloat(c2.paddingBottom)-kids.reduce((a,c)=>a+c.getBoundingClientRect().height,0)-(parseFloat(c2.rowGap)||0)*(kids.length-1)); }; document.documentElement.setAttribute('data-slack', slack(rt)+'/'+slack(rt.children[1])); },1500);
`;
for (const [name, html] of Object.entries(boards)) {
  const wide = name.startsWith('Wide') && !SIZES[name], sz = SIZES[name] || [390, 844];
  writeFileSync(`${PREV}/${name.replace('.dc.html', '')}.html`, `<!doctype html><html><head><meta charset="utf-8"><style>${wide ? 'html,body{margin:0;background:#fff}' : `html,body{margin:0;background:#9aa0a6}#mount{width:${sz[0]}px;height:${sz[1]}px;overflow:hidden;background:#fff}`}</style></head><body><div id="mount"></div><script>const WIDE=${wide};const SRC=${JSON.stringify(html).replace(/<\/script/g, '<\\/script')};${shim}</script></body></html>`);
}
console.log(Object.entries(boards).map(([n, h]) => `${n}: ${h.length} chars`).join('\n'));
