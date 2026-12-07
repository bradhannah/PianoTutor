# Piano Tutor

A typing tutor for reading music. A note appears on the staff, you type its letter, and it turns green or red.

**Play it: <https://bradhannah.github.io/PianoTutor/>**

![The practice page part-way through a tune](design/screenshots/practice.png)

- Treble and bass clef, at true pitch
- Ten lessons that build out from middle C
- Real tunes once you know enough notes
- Drills on the notes you are slowest at
- Progress stays in your browser; back it up from Options

## Run it locally

One static page, no build step.

```bash
python3 -m http.server 4173
```

Tests: `node tests/logic.test.mjs` and `node tests/offline.test.mjs`.
