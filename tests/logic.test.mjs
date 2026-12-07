// Checks the parts of Piano Tutor that do not need a browser: the tunes, the lesson plan, the drills and the rules for progress.
// Run from the project folder: node tests/logic.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = html.match(/<script>\n([\s\S]*?)<\/script>/)[1];
const store = {};
const window = {
  matchMedia: null,
  location: { hash: '', protocol: 'file:' },
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
};
const nav = {};
vm.runInContext(src, vm.createContext({ window, document: { getElementById: () => null }, navigator: nav, performance: { now: () => 0 }, setTimeout, clearTimeout, console }));
const P = window.PianoTutor;
assert.ok(P, 'the app exposes its test hook');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').join('\n     ')); process.exitCode = 1; }
}
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const major = (k) => 12 * Math.floor(k / 7) + MAJOR[((k % 7) + 7) % 7];
const today = P.dayNo();
// A saved state at a given lesson, with every unlocked note answered right n times at ms each.
function stateAt(lesson, ms = 600, n = 5, extra = {}) {
  const s = P.blank();
  s.started = true;
  s.lesson = lesson;
  for (let L = 1; L <= lesson; L++) s.seen[L] = true;
  P.unlocked(lesson).forEach((d) => { s.notes[d] = Array.from({ length: n }, () => [ms, 1, today, '']); });
  return Object.assign(s, extra);
}
// The app runs in its own sandbox, so its objects are compared by value.
const same = (a, b, msg) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), msg);
const log = (...entries) => entries.map((e) => [e[0], e[1], today, e[2] || '']);

test('note names and pitches', () => {
  assert.equal(P.letter(0), 'C'); assert.equal(P.letter(4), 'G'); assert.equal(P.letter(-4), 'F'); assert.equal(P.letter(-1), 'B');
  assert.equal(P.letter(10), 'F'); assert.equal(P.letter(-10), 'G'); assert.equal(P.letter(7), 'C'); assert.equal(P.letter(-7), 'C');
  assert.equal(P.midi(0), 60); assert.equal(P.midi(4), 67); assert.equal(P.midi(-4), 53); assert.equal(P.midi(7), 72); assert.equal(P.midi(-7), 48);
  assert.equal(P.midi(10), 77); assert.equal(P.midi(-10), 43); assert.equal(P.midi(-1), 59); assert.equal(P.midi(1), 62);
  assert.equal(P.place(0), 'middle C'); assert.equal(P.place(4), 'treble G, line 2'); assert.equal(P.place(-4), 'bass F, line 4');
  assert.equal(P.place(3), 'treble F, space 1'); assert.equal(P.place(-3), 'bass G, space 4'); assert.equal(P.place(1), 'treble D, just below the staff');
  assert.equal(P.place(-1), 'bass B, just above the staff'); assert.equal(P.place(10), 'treble F, line 5'); assert.equal(P.place(-10), 'bass G, line 1');
  assert.equal(P.place(9), 'treble E, space 4'); assert.equal(P.place(-9), 'bass A, space 1');
});

test('each lesson adds one mirror pair, 21 notes in all', () => {
  same([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((L) => P.unlocked(L).length), [3, 5, 7, 9, 11, 13, 15, 17, 19, 21]);
  P.LESSONS.forEach((les, i) => {
    if (i === 0) { same(Array.from(les.adds), [0, 4, -4]); return; }
    assert.equal(les.adds.length, 2);
    assert.equal(les.adds[0], -les.adds[1], 'lesson ' + (i + 1) + ' adds a mirror pair');
    assert.ok(les.adds[0] > 0);
    // The words on the page must name the notes the lesson really adds.
    assert.ok(les.blurb.includes('treble ' + P.letter(les.adds[0])) && les.blurb.includes('bass ' + P.letter(les.adds[1])), 'blurb of lesson ' + (i + 1));
    assert.equal(les.facts[0][0], 'Treble ' + P.letter(les.adds[0])); assert.equal(les.facts[1][0], 'Bass ' + P.letter(les.adds[1]));
    assert.equal(les.pair, P.letter(les.adds[0]) + ' and ' + P.letter(les.adds[1]));
  });
});

test('every tune is in whole bars of four beats', () => {
  Object.keys(P.TUNES).forEach((name) => {
    const notes = P.parseTune(name + '@0');
    let bar = 0, bars = 0;
    notes.forEach((n, i) => {
      bar += n.len;
      assert.ok(bar <= 4, `${name}: note ${i + 1} runs over a bar line`);
      assert.equal(n.end, bar === 4, `${name}: bar line after note ${i + 1}`);
      if (bar === 4) { bar = 0; bars += 1; }
    });
    assert.equal(bar, 0, name + ' ends on a bar line');
    assert.ok(bars >= 4, name + ' has at least four bars');
    assert.ok(notes[notes.length - 1].fin && notes.filter((n) => n.fin).length === 1, name + ' has one final bar line');
    assert.ok(P.TUNES[name].beat >= 180 && P.TUNES[name].beat <= 560, name + ' has a sane playback speed');
    assert.ok(P.TUNES[name].title && P.TUNES[name].by, name + ' has a title and a source');
  });
  // Tunes written out again from their published scores, note by note: letter, a tick for the octave above or a comma for a note
  // below the keynote, and length in beats.
  const bars = (id) => { let s = ''; P.parseTune(id).forEach((n) => { s += P.letter(n.d) + (n.d >= 7 ? "'" : n.d < 0 ? ',' : '') + n.len + (n.fin ? '' : n.end ? ' | ' : ' '); }); return s; };
  const count = (id) => { const notes = P.parseTune(id); return [notes.length, notes.reduce((n, x) => n + x.len, 0)]; };
  // Joy to the World (Lowell Mason's 1839 setting, in 2/4 with an eighth note as one beat): twenty bars. The long note of bars 7 and 8
  // is tied in the score and struck again here; a dotted pair is evened out; of two sixteenths the second is kept.
  assert.equal(bars('joy@0'), "C'2 B1 A1 | G3 F1 | E2 D2 | C3 G1 | A3 A1 | B3 B1 | C'4 | C'3 C'1 | C'1 B1 A1 G1 | G1 F1 E1 C'1 | C'1 B1 A1 G1 | G1 F1 E1 E1 | "
    + "E1 E1 E1 F1 | G3 E1 | D1 D1 D1 E1 | F3 D1 | E1 C'2 A1 | G1 F1 E1 F1 | E2 D2 | C4");
  const joy = P.parseTune('joy@0');
  assert.equal(joy.length, 54);
  assert.equal(joy.reduce((n, x) => n + x.len, 0), 80);
  // Hot Cross Buns: the eight short notes are half as long as the three that open it.
  assert.equal(bars('hot@0'), 'E2 D2 | C4 | E2 D2 | C4 | C1 C1 C1 C1 | D1 D1 D1 D1 | E2 D2 | C4');
  // Auld Lang Syne (four-four, a quarter note as one beat): the first lead-in is left out, but the three that open the later lines
  // are notes of the tune and close bars 4, 8 and 12.
  assert.equal(bars('auld@0'), 'C1 C1 C1 E1 | D1 C1 D1 E1 | C1 C1 E1 G1 | A3 A1 | G1 E1 E1 C1 | D1 C1 D1 E1 | C1 A,1 A,1 G,1 | C3 A1 | '
    + 'G1 E1 E1 C1 | D1 C1 D1 A1 | G1 E1 E1 G1 | A3 A1 | G1 E1 E1 C1 | D1 C1 D1 E1 | C1 A,1 A,1 G,1 | C4');
  same(count('auld@0'), [55, 64]);
  // Hark! The Herald Angels Sing (four-four, a quarter note as one beat): twenty bars. Bars 13 to 16 and 17 to 20 differ only in
  // their last note, and both are played.
  assert.equal(bars('hark@0'), 'G,1 C1 C1 B,1 | C1 E1 E1 D1 | G1 G1 G1 F1 | E1 D1 E2 | G,1 C1 C1 B,1 | C1 E1 E1 D1 | G1 D1 D1 B,1 | B,1 A,1 G,2 | '
    + 'G1 G1 G1 C1 | F1 E1 E1 D1 | G1 G1 G1 C1 | F1 E1 E1 D1 | A1 A1 A1 G1 | F1 E1 F2 | D1 E1 G1 C1 | C1 D1 E2 | '
    + 'A1 A1 A1 G1 | F1 E1 F2 | D1 E1 G1 C1 | C1 D1 C2');
  same(count('hark@0'), [74, 80]);
  // Korobeiniki in the arrangement most people know from a falling-blocks game (an eighth note as one beat). The folk-song score holds
  // one B in bar 13 as it does in bar 5. This arrangement strikes it twice there, and that is the one written here.
  assert.equal(bars('korobeiniki@0'), 'E2 B,1 C1 | D2 C1 B,1 | A,2 A,1 C1 | E2 D1 C1 | B,3 C1 | D2 E2 | C2 A,2 | A,4 | '
    + 'D3 F1 | A2 G1 F1 | E3 C1 | E2 D1 C1 | B,2 B,1 C1 | D2 E2 | C2 A,2 | A,4');
  same(count('korobeiniki@0'), [37, 64]);
  // Go Tell Aunt Rhody as the folk song is printed (four-four, a quarter note as one beat): bar 6 falls to the keynote, struck again
  // as the lead-in to the last line, and bar 7 steps down from fa. The hymn form of the same tune ends E E | D C D E | C instead.
  assert.equal(bars('rhody@0'), 'E2 E1 D1 | C2 C2 | D2 D1 F1 | E1 D1 C2 | G2 G1 F1 | E2 C1 C1 | D1 F1 E1 D1 | C4');
  same(count('rhody@0'), [22, 32]);
  // Aura Lee as it is printed in four-four (a quarter note as one beat): the last line is not a copy of the first strain's ending.
  // The keynote leads in at the end of bar 14, and bar 15 dips to the note below it and rises to mi before coming home.
  assert.equal(bars('aura@0'), 'G,1 C1 B,1 C1 | D1 A,1 D2 | C1 B,1 A,1 B,1 | C4 | G,1 C1 B,1 C1 | D1 A,1 D2 | C1 B,1 A,1 B,1 | C4 | '
    + 'E1 E1 E2 | E1 E1 E2 | E1 D1 C1 D1 | E4 | E1 E1 F1 E1 | D1 A,1 D1 C1 | C1 B,1 E1 D1 | C4');
  same(count('aura@0'), [48, 64]);
  // Rain, Rain, Go Away is the two-line chant, played twice, so that it stays on three notes. The four-line version also in print
  // has a different second half, which needs notes the first lesson with tunes does not have.
  assert.equal(bars('rain@0'), 'G2 E2 | G1 G1 E2 | G1 G1 E1 A1 | G1 G1 E2 | G2 E2 | G1 G1 E2 | G1 G1 E1 A1 | G1 G1 E2');
  same(count('rain@0'), [24, 32]);
  // Every tune comes to rest where it should: on its keynote, except a sol-mi chant, a dorian shanty and a minor-key song.
  const FINAL = { rain: 2, sailor: 1, korobeiniki: -2 };
  P.ALL_IDS.forEach((id) => {
    const cut = id.indexOf('@'), base = id.slice(0, cut), at = parseInt(id.slice(cut + 1), 10), notes = P.parseTune(id), last = notes[notes.length - 1].d - at;
    assert.equal(last, base in FINAL ? FINAL[base] : 0, id + ' ends on its final note');
  });
});

test('every placement sounds its tune correctly on white keys', () => {
  P.ALL_IDS.forEach((id) => {
    const [name, atText] = id.split('@'), at = Number(atText);
    assert.ok(['C', 'F', 'G'].includes(P.letter(at)), id + ' has its keynote on C, F or G');
    P.TUNES[name].src.split(' ').forEach((tok) => {
      const k = parseInt(tok, 10);
      assert.equal(P.midi(at + k) - P.midi(at), major(k), `${id}: scale step ${k} needs a black key at this height`);
    });
  });
});

test('every placement belongs to its lesson and uses the new pair', () => {
  const used = {};
  for (let L = 3; L <= 10; L++) {
    const ids = P.PLAN[L], open = P.unlocked(L), before = P.unlocked(L - 1), adds = Array.from(P.LESSONS[L - 1].adds), seenPair = new Set();
    assert.equal(ids.length, 4, 'lesson ' + L + ' has four tunes');
    ids.forEach((id) => {
      assert.ok(!used[id], id + ' appears once');
      used[id] = true;
      const notes = P.parseTune(id), ds = notes.map((n) => n.d);
      ds.forEach((d) => assert.ok(open.includes(d), `${id}: note ${d} is not unlocked in lesson ${L}`));
      assert.ok(ds.some((d) => adds.includes(d)), id + ' uses the new pair of lesson ' + L);
      assert.ok(!ds.every((d) => before.includes(d)), id + ' could not have been played a lesson earlier');
      ds.forEach((d) => { if (adds.includes(d)) seenPair.add(d); });
      notes.forEach((n) => { if (n.d !== 0) assert.equal(n.bass, n.d < 0, id + ': staff of note ' + n.d); });
      const info = P.tuneInfo(id);
      assert.equal(info.L, L); assert.equal(info.count, notes.length); assert.equal(info.of, 4);
      assert.equal(Object.values(info.counts).reduce((a, b) => a + b, 0), notes.length);
    });
    assert.equal(seenPair.size, 2, 'both new notes of lesson ' + L + ' turn up in its tunes');
  }
  assert.equal(P.ALL_IDS.length, 32);
  assert.equal(P.PLAN[1], undefined); assert.equal(P.PLAN[2], undefined);
  assert.equal(new Set(P.ALL_IDS.map((id) => id.split('@')[0])).size, Object.keys(P.TUNES).length, 'every tune in the library is placed somewhere');
});

test('saved progress is rebuilt safely from anything', () => {
  // A number field holding an object that cannot be turned into a number must not stop the rebuild.
  const odd = P.sanitize({ started: true, lesson: { toString: 1 }, warmDay: [{ valueOf: null, toString: null }], notes: { 0: [[{ toString: 1 }, 1, { toString: 1 }, '']] }, last: { kind: 'warm', L: { toString: 1 } } });
  same([odd.started, odd.lesson, odd.warmDay, odd.notes[0], odd.last.L], [true, 1, 0, [[0, 1, 0, '']], 1]);
  [null, undefined, 3, 'x', [], { lesson: 'abc' }, { lesson: 99, fin: true, notes: 7, tunes: [], days: 'no', opts: 5, last: { kind: 'tune', id: 'nope' } }].forEach((junk) => {
    const s = P.sanitize(junk);
    assert.ok(s.lesson >= 1 && s.lesson <= 10);
    assert.equal(typeof s.opts.goal, 'number');
    assert.equal(s.last, null);
    same(Object.keys(s.notes), []);
  });
  assert.equal(P.sanitize({ lesson: 99, fin: true }).lesson, 10);
  assert.equal(P.sanitize({ lesson: 4, fin: true }).fin, false, 'finished only makes sense at lesson 10');
  const s = P.sanitize({
    started: true, lesson: 4, seen: { 4: true }, warmN: { 4: 2, 77: 5 }, tunes: { 'hot@0': { n: 2, best: 48, last: today }, 'evil@0': { n: 1 }, 'mary@0': { n: 0 } },
    notes: { 3: [[700, 1, today, ''], [0, 0, today, 'E'], 'junk', [1e9, true, today, 'zz']], 99: [[1, 1, 1, '']], '-3': 'no' },
    days: { [today]: { n: 12, best: 44 }, bogus: { n: 1 } }, opts: { goal: 80, explain: 'never', names: 'sometimes', sound: false, keys: 'letters' },
    last: { kind: 'trouble', L: 4, n: 29, right: 27, npm: 41, per: [[3, 900, 4, 1], [55, 1, 1, 1]], before: [[-3, 1700], ['x', 1]] },
  });
  assert.equal(s.lesson, 4); assert.ok(s.seen[1] && s.seen[3] && s.seen[4]); same(s.warmN, { 4: 2 });
  same(Object.keys(s.tunes), ['hot@0']);
  same(s.notes[3], [[700, 1, today, ''], [0, 0, today, 'E'], [60000, 1, today, '']]);
  assert.equal(s.notes[99], undefined); assert.equal(s.notes[-3], undefined);
  same(Object.keys(s.days), [String(today)]);
  assert.equal(s.opts.goal, 80); assert.equal(s.opts.explain, 'never'); assert.equal(s.opts.names, 'after'); assert.equal(s.opts.sound, false); assert.equal(s.opts.keys, 'letters');
  same(s.last.per, [[3, 900, 4, 1]]); same(s.last.before, [[-3, 1700]]);
  same(P.sanitize(JSON.parse(JSON.stringify(s))), s, 'a clean state survives a round trip');
  const long = P.sanitize({ notes: { 0: Array.from({ length: 50 }, (_, i) => [i + 1, 1, today, '']) } });
  assert.equal(long.notes[0].length, 20); assert.equal(long.notes[0][19][0], 50);
});

test('a note is judged from its recent answers', () => {
  const s = P.set(stateAt(4));
  const state = (entries) => { s.notes[3] = log(...entries); return P.noteStat(3).state; };
  assert.equal(state([]), 'new');
  assert.equal(state([[600, 1], [700, 1]]), 'new', 'two answers are not enough');
  assert.equal(state([[600, 1], [700, 1], [800, 1]]), 'ok');
  assert.equal(state([[1000, 1], [1000, 1], [1000, 1]]), 'ok', 'exactly the goal counts');
  assert.equal(state([[1100, 1], [1200, 1], [1300, 1]]), 'mid');
  assert.equal(state([[1600, 1], [1700, 1], [1800, 1]]), 'bad');
  assert.equal(state([[600, 1], [600, 1], [600, 1], [0, 0, 'E']]), 'ok', 'one miss is forgiven');
  assert.equal(state([[600, 1], [600, 1], [600, 1], [0, 0, 'E'], [0, 0, 'E']]), 'mid');
  assert.equal(state([[600, 1], [600, 1], [600, 1], [0, 0, 'E'], [0, 0, 'E'], [0, 0, 'E']]), 'bad');
  assert.equal(state([[0, 0, 'E'], [0, 0, 'E']]), 'mid', 'two misses and nothing else is already a worry');
  assert.equal(state([[0, 1], [0, 1], [0, 1], [0, 1]]), 'new', 'answers that were not timed prove nothing');
  // Old misses scroll out of the last eight answers.
  assert.equal(state([[0, 0, 'E'], [0, 0, 'E'], [0, 0, 'E'], ...Array.from({ length: 8 }, () => [600, 1])]), 'ok');
  // The goal sets the bar.
  s.notes[3] = log([900, 1], [900, 1], [900, 1]);
  s.opts.goal = 80; assert.equal(P.noteStat(3).state, 'mid');
  s.opts.goal = 40; assert.equal(P.noteStat(3).state, 'ok');
  s.opts.goal = 60;
});

test('trouble notes are the three that cost the most, with the pattern behind them', () => {
  const s = P.set(stateAt(4));
  same(P.troubleNotes(), []);
  s.notes[-3] = log([1700, 1], [1700, 1], [1700, 1], [0, 0, 'E'], [0, 0, 'E'], [0, 0, 'E'], [0, 0, 'B']);
  s.notes[3] = log([1300, 1], [1300, 1], [1300, 1], [0, 0, 'E'], [0, 0, 'E']);
  s.notes[-2] = log([1100, 1], [1100, 1], [1100, 1]);
  s.notes[2] = log([1050, 1], [1050, 1], [1050, 1]);
  same(P.troubleNotes().map((x) => x.d), [-3, 3, -2]);
  same(P.pattern(-3), { k: 'E', kind: 'clef' }, 'bass G read as the treble space in the same position');
  same(P.pattern(3), { k: 'E', kind: 'low' });
  assert.equal(P.pattern(-2), null);
  assert.match(P.troubleWhy(P.noteStat(-3)), /^Missed 4 of the last 7\. You usually type E: on the treble staff that space is E\.$/);
  assert.match(P.troubleWhy(P.noteStat(3)), /one step low/);
  assert.match(P.troubleWhy(P.noteStat(-2)), /^No misses in the last 3\. Right, but you stop to work it out\.$/);
  // A locked note is never a trouble note.
  s.notes[9] = log([0, 0, 'A'], [0, 0, 'A'], [0, 0, 'A']);
  assert.ok(!P.troubleNotes().some((x) => x.d === 9));
  // Two different wrong letters are not a pattern.
  s.notes[2] = log([0, 0, 'A'], [0, 0, 'B']);
  assert.equal(P.pattern(2), null);
});

test('logging keeps the last twenty answers and counts the day', () => {
  const s = P.set(stateAt(3));
  for (let i = 0; i < 30; i++) P.logAnswer(2, 500 + i, true, 'E');
  assert.equal(s.notes[2].length, 20);
  assert.equal(s.notes[2][19][0], 529);
  P.logAnswer(2, 0, false, 'F');
  same(s.notes[2][19], [0, 0, today, 'F']);
  assert.equal(s.days[today].n, 31);
  P.logAnswer(2, 999999, true, 'E');
  assert.equal(s.notes[2][19][0], 60000);
});

test('a warm-up is sixteen notes in four bars with no note twice in a row', () => {
  for (let L = 1; L <= 10; L++) {
    for (let round = 0; round < 60; round++) {
      const s = P.set(stateAt(L, round % 3 === 0 ? 600 : 1300, round % 4 === 0 ? 0 : 5));
      if (round % 5 === 0) { const d = P.unlocked(L)[round % P.unlocked(L).length]; s.notes[d] = log([0, 0, 'A'], [0, 0, 'A'], [0, 0, 'A']); }
      if (round % 7 === 0 && L === 10) s.fin = true;
      const w = P.warmSession(), open = P.unlocked(L);
      assert.equal(w.notes.length, 16);
      w.notes.forEach((n, i) => {
        assert.ok(open.includes(n.d), `lesson ${L}: note ${n.d} is locked`);
        assert.equal(n.len, 1); assert.equal(n.end, i % 4 === 3); assert.equal(n.fin, i === 15);
        if (n.d !== 0) assert.equal(n.bass, n.d < 0);
        if (i) assert.notEqual(n.d, w.notes[i - 1].d, `lesson ${L}: the same note twice in a row`);
      });
      if (!s.fin) Array.from(P.LESSONS[L - 1].adds).forEach((d) => assert.ok(w.notes.filter((n) => n.d === d).length >= 3, `lesson ${L}: the new note ${d} comes up three times`));
      P.troubleNotes().forEach((x) => assert.ok(w.notes.filter((n) => n.d === x.d).length >= 2, 'a trouble note comes up twice'));
    }
  }
});

test('a practice drill keeps to the notes of the earlier lesson asked for', () => {
  for (let L = 2; L <= 10; L++) {
    for (let old = 1; old <= L; old++) {
      for (let round = 0; round < 8; round++) {
        const s = P.set(stateAt(L, round % 3 === 0 ? 600 : 1300, round % 4 === 0 ? 0 : 5));
        if (round % 2 === 0) { const d = P.unlocked(L)[round % P.unlocked(L).length]; s.notes[d] = log([0, 0, 'A'], [0, 0, 'A'], [0, 0, 'A']); }
        if (L === 10 && round % 2) s.fin = true;
        const w = P.warmSession(old), open = P.unlocked(old);
        assert.equal(w.notes.length, 16);
        w.notes.forEach((n, i) => {
          assert.ok(open.includes(n.d), `practising lesson ${old} from lesson ${L}: note ${n.d} is not one of that lesson's`);
          assert.equal(n.len, 1); assert.equal(n.end, i % 4 === 3); assert.equal(n.fin, i === 15);
          if (i) assert.notEqual(n.d, w.notes[i - 1].d, 'the same note twice in a row');
        });
        Array.from(P.LESSONS[old - 1].adds).forEach((d) => assert.ok(w.notes.filter((n) => n.d === d).length >= 3, `lesson ${old}'s own note ${d} comes up three times`));
        w.focus.forEach((d) => assert.ok(open.includes(d), 'the drill leans only on notes of that lesson'));
      }
    }
  }
});

test('an earlier lesson can be practised at any time, and no other', () => {
  const at = (hash, s) => { P.set(s); window.location.hash = hash; const v = P.resolve(); return typeof v === 'string' ? v : 'page'; };
  assert.equal(at('#/play/lesson/1', stateAt(4)), 'page');
  assert.equal(at('#/play/lesson/3', stateAt(4)), 'page');
  assert.equal(at('#/play/lesson/4', stateAt(4)), '#/home', 'the lesson in hand has its own drills');
  assert.equal(at('#/play/lesson/5', stateAt(4)), '#/home', 'a lesson not reached yet');
  assert.equal(at('#/play/lesson/0', stateAt(4)), '#/home');
  assert.equal(at('#/play/lesson/x', stateAt(4)), '#/home');
  assert.equal(at('#/play/lesson/1', stateAt(1)), '#/home');
  const unseen = stateAt(4);
  delete unseen.seen[4];
  assert.equal(at('#/play/lesson/2', unseen), 'page', 'even before the new lesson\'s notes are met');
  assert.equal(at('#/play/lesson/10', stateAt(10, 600, 5, { fin: true })), 'page', 'every lesson, once all ten are done');
  assert.equal(at('#/play/lesson/10', stateAt(10)), '#/home');
  // What it leaves behind: results of its own, and nothing counted towards the lesson in hand.
  const kept = P.sanitize(Object.assign(stateAt(4), { last: { kind: 'lesson', id: '', L: 2, n: 16, right: 15, npm: 50, prev: 0, plays: 0, run: 9, day: today, per: [[0, 700, 4, 0]], before: [] } }));
  assert.equal(kept.last.kind, 'lesson');
  assert.equal(kept.last.L, 2);
  P.set(kept);
  window.location.hash = '#/results';
  const page = P.resolve();
  assert.ok(/Practice complete/.test(page.html) && page.html.includes(P.LESSONS[1].name), 'its results name the lesson practised');
  assert.ok(page.html.includes('data-go="#/play/lesson/2" data-primary>Practise again<'), 'and offer the same drill again');
  // A lesson that can no longer be practised (it is the one in hand again) gets the ordinary way on.
  P.set(Object.assign(stateAt(2), { last: kept.last }));
  assert.ok(!P.resolve().html.includes('Practise again'));
  window.location.hash = '';
  P.set(P.blank());
});

test('a trouble drill is eight whole bars around the trouble notes', () => {
  assert.equal((P.set(stateAt(4)), P.troubleSession()), null, 'no trouble notes, no drill');
  for (let L = 1; L <= 10; L++) {
    for (let round = 0; round < 40; round++) {
      const s = P.set(stateAt(L)), open = P.unlocked(L);
      const picks = [open[round % open.length], open[(round * 3 + 1) % open.length], open[(round * 5 + 2) % open.length]].slice(0, 1 + (round % 3));
      picks.forEach((d) => { s.notes[d] = log([1700, 1], [1700, 1], [1700, 1]); });
      if (round % 2 && L >= 3) for (let k = 3; k <= L; k++) P.PLAN[k].forEach((id) => { s.tunes[id] = { n: 1, best: 40, last: today }; });
      const focus = P.troubleNotes().map((x) => x.d), t = P.troubleSession();
      assert.ok(t, 'lesson ' + L + ' has a drill');
      same(Array.from(t.focus), focus);
      let bar = 0, bars = 0;
      t.notes.forEach((n, i) => {
        assert.ok(open.includes(n.d), `lesson ${L}: note ${n.d} is locked`);
        bar += n.len;
        assert.ok(bar <= 4);
        assert.equal(n.end, bar === 4);
        if (bar === 4) { bar = 0; bars += 1; }
        assert.equal(n.fin, i === t.notes.length - 1);
        if (n.d !== 0) assert.equal(n.bass, n.d < 0);
      });
      assert.equal(bars, 8); assert.equal(bar, 0);
      focus.forEach((d) => assert.ok(t.notes.some((n) => n.d === d), 'every trouble note is in the drill'));
      const share = t.notes.filter((n) => focus.includes(n.d)).length / t.notes.length;
      assert.ok(share >= 0.25, `the drill leans on the trouble notes (${Math.round(share * 100)}%)`);
      if (!(round % 2 && L >= 3)) assert.equal(t.lifted, 0); else assert.ok(t.lifted <= 4);
    }
  }
});

test('the next step walks a learner through a lesson', () => {
  let s = P.set(P.blank());
  s.started = true; s.seen[1] = true;
  assert.equal(P.nextStep().kind, 'warm'); assert.equal(P.nextStep().label, 'Start lesson 1');
  s = P.set(stateAt(1, 600, 5, { warmN: { 1: 1 } }));
  assert.equal(P.canFinish(1), false, 'lesson 1 wants two drills');
  assert.equal(P.nextStep().label, 'Continue lesson');
  s.warmN[1] = 2;
  assert.equal(P.canFinish(1), true); assert.equal(P.nextStep().kind, 'done'); assert.equal(P.nextStep().go, '#/done/1');
  P.advance();
  assert.equal(s.lesson, 2); assert.equal(P.nextStep().kind, 'new'); assert.equal(P.nextStep().go, '#/new/2');

  s = P.set(stateAt(4));
  delete s.seen[4];
  assert.equal(P.nextStep().kind, 'new'); assert.equal(P.canFinish(4), false);
  s.seen[4] = true;
  assert.equal(P.nextStep().kind, 'warm', 'the day starts with a warm-up');
  s.warmN[4] = 1; s.warmDay = today;
  assert.equal(P.nextStep().kind, 'tune'); assert.equal(P.nextStep().go, '#/play/tune/4-1');
  // With a trouble note, the tune that holds the most of it goes first.
  s.notes[-3] = log([1700, 1], [1700, 1], [1700, 1]);
  const counts = P.PLAN[4].map((id) => P.tuneInfo(id).counts[-3] || 0), top = P.PLAN[4][counts.indexOf(Math.max(...counts))];
  assert.equal(P.nextTune(4), top);
  P.PLAN[4].forEach((id) => { s.tunes[id] = { n: 1, best: 40, last: today }; });
  assert.equal(P.nextStep().kind, 'trouble', 'tunes done, one note still slow');
  assert.equal(P.canFinish(4), false);
  s.notes[-3] = log([600, 1], [600, 1]);
  assert.equal(P.nextStep().kind, 'warm', 'tunes done, one note not timed enough');
  s.notes[-3] = log([600, 1], [600, 1], [600, 1]);
  assert.equal(P.canFinish(4), true); assert.equal(P.nextStep().kind, 'done');
  assert.equal(P.canFinish(3), false, 'only the current lesson can be finished');
  const g = P.gate();
  same([g.n, g.ok, g.tunes, g.played], [9, 9, 4, 4]);
  P.advance();
  assert.equal(s.lesson, 5);
  // A lesson, once finished, stays finished even if a note slows down again.
  s.notes[0] = log([1900, 1], [1900, 1], [1900, 1]);
  assert.equal(s.lesson, 5); assert.equal(P.sanitize(JSON.parse(JSON.stringify(s))).lesson, 5);

  s = P.set(stateAt(10, 600, 5, { warmN: { 10: 1 }, warmDay: today }));
  P.ALL_IDS.forEach((id, i) => { s.tunes[id] = { n: 1, best: 40, last: today - i }; });
  assert.equal(P.canFinish(10), true);
  P.advance();
  assert.equal(s.fin, true); assert.equal(s.lesson, 10);
  P.advance();
  assert.equal(s.lesson, 10);
  assert.equal(P.nextStep().kind, 'tune'); assert.equal(P.nextStep().go, P.tuneHash(P.ALL_IDS[P.ALL_IDS.length - 1]), 'afterwards, the tune not played for longest');
  s.warmDay = today - 1;
  assert.equal(P.nextStep().kind, 'warm');
});

test('the typing line fits the window', () => {
  let g = P.geometry(1120, 800, false);
  same([g.S, g.H, g.cap, g.AL, g.rowTop], [16, 364, 12, 144, 314]);
  g = P.geometry(358, 844, true);
  same([g.S, g.H, g.cap, g.AL, g.rowTop], [13, 296, 8, 108, 257]);
  // A 375 px wide phone gives the sheet 343 px: the staff shrinks half a step so that two bars still fit on a line.
  g = P.geometry(343, 812, true);
  same([g.S, g.cap], [12.5, 8]);
  // A 320 px wide sheet cannot hold two bars at a readable size, so it keeps the full-size staff and one bar.
  g = P.geometry(288, 800, true);
  same([g.S, g.cap], [13, 5]);
  // A sheet just wide enough for the laptop spacing: a slightly smaller staff, two bars.
  g = P.geometry(600, 900, false);
  same([g.S, g.cap], [14, 8]);
  for (let w = 240; w <= 1600; w += 17) {
    for (let vh = 300; vh <= 1400; vh += 53) {
      [true, false].forEach((narrow) => {
        const x = P.geometry(w, vh, narrow);
        assert.ok(x.S >= 9 && x.S <= 16 && x.cap >= 4 && x.cap <= 12, `staff ${x.S}, ${x.cap} notes at ${w}x${vh}`);
        assert.ok(x.rowTop + x.boxH + 6 <= x.H, 'the letters fit on the sheet');
        // Four quarter notes, the fullest bar, never touch.
        assert.ok((w - x.AL - x.AR) / x.cap >= 1.6 * x.S || x.cap === 4, `notes have room at ${w}x${vh}`);
      });
    }
  }
});

test('a tune address gives its place in the plan and never its name', () => {
  assert.equal(P.tuneHash('hot@0'), '#/play/tune/3-1');
  assert.equal(P.tuneHash('twinkle@-3'), '#/play/tune/4-1');
  assert.equal(P.tuneHash('hark@-7'), '#/play/tune/10-4');
  const seen = new Set();
  P.ALL_IDS.forEach((id) => {
    const h = P.tuneHash(id);
    assert.match(h, /^#\/play\/tune\/\d+-\d$/, id);
    assert.ok(!seen.has(h), 'two tunes share ' + h);
    seen.add(h);
    assert.equal(P.tuneFrom(h.split('/').pop()), id);
    assert.equal(P.tuneFrom(id), id, 'an address with the tune id is still understood');
  });
  ['', '0-1', '3-5', '3-0', '11-1', '3-', '-1', 'hot', 'hot@1', '3-1x', ' 3-1'].forEach((s) => assert.equal(P.tuneFrom(s), '', JSON.stringify(s)));
});

test('only a Safari tab on an iPhone or iPad is told to use the Home Screen', () => {
  const set = (o) => { Object.keys(nav).forEach((k) => delete nav[k]); Object.assign(nav, o); };
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
  set({});
  assert.equal(P.iosTab(), false, 'no browser at all');
  set({ userAgent: iphone });
  assert.equal(P.iosTab(), true, 'an iPhone in Safari');
  set({ userAgent: iphone, standalone: true });
  assert.equal(P.iosTab(), false, 'the same iPhone, opened from the Home Screen');
  set({ userAgent: mac, maxTouchPoints: 5 });
  assert.equal(P.iosTab(), true, 'an iPad, which says it is a Mac');
  set({ userAgent: mac, maxTouchPoints: 0 });
  assert.equal(P.iosTab(), false, 'a Mac');
  set({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36', maxTouchPoints: 5 });
  assert.equal(P.iosTab(), false, 'an Android phone');
  set({});
});

test('an old tune address is rewritten, and a tune not reached yet goes home', () => {
  const at = (hash, s) => { P.set(s); window.location.hash = hash; const v = P.resolve(); return typeof v === 'string' ? v : 'page'; };
  assert.equal(at('#/play/tune/twinkle@-3', stateAt(4)), '#/play/tune/4-1', 'an address that names the tune is replaced');
  assert.equal(at('#/play/tune/4-1', stateAt(4)), 'page');
  assert.equal(P.resolve().foot, true, 'the practice page opens at its foot when the window is too short for it');
  window.location.hash = '#/home';
  assert.ok(!P.resolve().foot, 'and no other page does');
  assert.equal(at('#/play/tune/4-1', stateAt(3)), '#/home', 'a tune from a lesson not reached yet');
  assert.equal(at('#/play/tune/twinkle@-3', stateAt(3)), '#/home', 'and a rewrite does not confirm its name');
  assert.equal(at('#/play/tune/nothing', stateAt(4)), '#/home');
  const unseen = stateAt(4);
  delete unseen.seen[4];
  assert.equal(at('#/play/tune/4-1', unseen), '#/new/4', 'the notes of a lesson are met before they are played');
  assert.equal(at('#/home', P.blank()), '#/welcome');
  assert.equal(at('#/welcome', stateAt(2)), '#/home');
  window.location.hash = '';
  P.set(P.blank());
});

test('a practice page laid out again keeps to its foot only if it stood there', () => {
  // Figures from Safari on an iPhone held sideways: the page is 335px tall in a window of 292px, so it scrolls by 43px, and in the
  // middle of a swipe the window is 285px tall for a moment, so it scrolls by 50px.
  assert.equal(P.atFoot(43, 43, 50), true, 'at the keys when the bars of the browser change: it follows the foot');
  assert.equal(P.atFoot(0, 43, 50), false, 'scrolled up to the header: it is left there');
  assert.equal(P.atFoot(13, 50, 43), false, 'and part of the way up');
  assert.equal(P.atFoot(42, 43, 43), true, 'within two pixels of the foot');
  assert.equal(P.atFoot(0, 0, 43), true, 'a page that fitted its window, then a phone turned on its side');
  assert.equal(P.atFoot(26, 86, 26), true, 'pulled up by the browser when the window grew');
  assert.equal(P.atFoot(0, 86, 26), false, 'at the top when the window grew');
  assert.equal(P.atFoot(0, 43, 0), true, 'a page that fits again has nowhere else to stand');
});

test('a run with no right answer never shows a speed of 0', () => {
  const id = 'twinkle@-3', s = stateAt(4);
  const last = (o) => Object.assign({ kind: 'tune', id: id, L: 4, n: 42, right: 0, npm: 0, prev: 0, plays: 1, run: 0, day: today, per: [], before: [] }, o);
  const page = (tune, l) => { s.tunes[id] = tune; s.last = l; P.set(s); return P.viewResults().html; };
  let html = page({ n: 2, best: 0, last: today }, last({}));
  assert.ok(html.includes('<span class="figs">–</span>'), 'the results page shows a dash');
  assert.ok(!html.includes('class="verdict'), 'and quotes no best');
  assert.ok(P.tuneRow(id, '').includes('>Played<') && !P.tuneRow(id, '').includes('Best'), 'the tune row says played');
  // The first real speed after such a run is a best with nothing to compare it with.
  html = page({ n: 3, best: 31, last: today }, last({ npm: 31, right: 40, plays: 2 }));
  assert.ok(html.includes('New best.</div>') && html.includes('<span class="figs">31</span>'));
  assert.ok(P.tuneRow(id, '').includes('>Best 31<'));
  html = page({ n: 4, best: 31, last: today }, last({ npm: 12, right: 30, prev: 31, plays: 3 }));
  assert.ok(html.includes('Your best is 31.'));
  html = page({ n: 5, best: 44, last: today }, last({ npm: 44, right: 42, prev: 31, plays: 4 }));
  assert.ok(html.includes('New best. Your last best was 31.'));
  html = page({ n: 1, best: 0, last: today }, last({ plays: 0 }));
  assert.ok(html.includes('First time through.'));
  s.last = { kind: 'warm', id: '', L: 4, n: 16, right: 0, npm: 0, prev: 0, plays: 0, run: 0, day: today, per: [], before: [] };
  P.set(s);
  assert.ok(P.viewResults().html.includes('<b>–</b>a minute'), 'a drill with no right answer shows a dash too');
  P.set(P.blank());
});

console.log(process.exitCode ? '\nSome checks failed.' : `\nAll ${passed} checks passed.`);
