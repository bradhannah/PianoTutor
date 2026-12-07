# Piano Tutor

A typing tutor for reading music. A note appears on the staff, you answer with its letter, and it turns green or red. Speed is the score: a note counts as learned when you can name it at a steady pace, not just eventually.

**Play it: <https://bradhannah.github.io/PianoTutor/>**

It runs in any modern browser on a phone, tablet or computer. There is nothing to install and no account.

![The practice page part-way through a tune: notes on the grand staff in green and red, the letters typed so far, and piano keys to answer with](design/screenshots/practice.png)

## How it works

- **Both clefs, true pitch.** Notes are drawn on a real grand staff with proper treble and bass clefs, and each one sounds at its actual pitch when you answer.
- **Ten lessons, built out from middle C.** Lesson 1 is the three anchors: middle C, treble G and bass F. Each lesson after that adds a mirror pair, one note above middle C and one below, until all 21 notes from the bottom line of the bass staff to the top line of the treble staff are in play.
- **Drills, then real tunes.** New notes are met in short drills. From lesson 3 on, each lesson also unlocks four tunes: well-known melodies set in the notes learned so far, one note at a time, so you are reading music and not random dots. Some melodies come back in a later lesson, moved to another part of the staff.
- **Mystery tunes.** A tune keeps its name hidden until you finish it. Recognising it by ear is the reward.
- **Few hints.** The page explains an answer when you miss it and otherwise stays out of the way.
- **Trouble notes.** The app times every answer and keeps track of the notes you are slowest on. It offers short drills on those notes, and plays first the tune that holds the most of them.
- **Answer your way.** Type A to G on a keyboard, or tap the on-screen piano keys or letter buttons.

<img src="design/screenshots/lessons-phone.png" alt="The lessons page on a phone" width="320">

## Your progress

Progress is saved in the browser you play in and nowhere else. It is not sent anywhere.

- **Back up and restore** from Options. The backup is a small file you can restore in any browser.
- **On an iPhone or iPad**, add the page to the Home Screen (Share, then Add to Home Screen in Safari). It then opens full screen, works offline and keeps its progress; Safari can clear what an ordinary page has saved after a week without a visit. The Home Screen app starts empty, so back up first and restore the file there.

## Options

| Option | Choices |
| --- | --- |
| Explain answers | Misses, Always, Never |
| Tune names | After playing, Always |
| Note sound | Piano, Off |
| Sound on a wrong note | On, Off |
| Play the tune back at the end | On, Off |
| Goal, notes a minute | 40, 60, 80 |
| Key layout | Piano, A to G |

## Run it yourself

The whole app is one static page: `index.html` holds the markup, styles and script, with no build step and no dependencies.

```bash
python3 -m http.server 4173
```

Then open <http://localhost:4173>. Any static file server works. Opening `index.html` straight from disk also works, without the offline support.

To host your own copy, fork the repository and turn on GitHub Pages for the `main` branch.

### Tests

The tests need Node and nothing else; they use only its built-in modules.

```bash
node tests/logic.test.mjs
```

```bash
node tests/offline.test.mjs
```

The first checks the tunes, the lesson plan, the drills and the rules for progress. The second runs the offline worker, `sw.js`, against a stand-in cache, network and clock.

### What is in the repository

| Path | What it is |
| --- | --- |
| `index.html` | The app |
| `sw.js` | Service worker: keeps the app and its fonts available offline |
| `manifest.webmanifest`, `icon*.png`, `icon.svg` | Home Screen name and icons |
| `tests/` | The two test scripts above |
| `design/wireframes/` | The wireframes the app was built from, and the script that generates them |
| `design/screenshots/` | The pictures on this page |

## The tunes

All 23 melodies are in the public domain, checked against published notation and set as a single line of notes. Open the list only if you do not mind knowing what the mystery tunes are.

<details>
<summary>The tune list (spoilers)</summary>

| Tune | Source |
| --- | --- |
| Au clair de la lune | French folk song, 18th century |
| Auld Lang Syne | Traditional Scottish air |
| Aura Lee | George R. Poulton, 1861 |
| Deck the Halls | Welsh carol, 18th century |
| Drunken Sailor | Sea shanty, 19th century |
| Frère Jacques | French round, 18th century |
| Go Tell Aunt Rhody | Traditional, 18th century |
| Good King Wenceslas | Carol melody, 13th century |
| Hark! The Herald Angels Sing | Felix Mendelssohn, 1840 |
| Hot Cross Buns | English street cry, 18th century |
| Jingle Bells | James Pierpont, 1857 |
| Joy to the World | Arranged by Lowell Mason, 1839 |
| Korobeiniki | Russian folk song, 1860s |
| Largo from the New World Symphony | Antonín Dvořák, 1893 |
| Lightly Row | German folk tune, 18th century |
| London Bridge Is Falling Down | Traditional English |
| Long, Long Ago | Thomas Haynes Bayly, 1833 |
| Mary Had a Little Lamb | American song tune, 19th century |
| Ode to Joy | Ludwig van Beethoven, 1824 |
| Old MacDonald Had a Farm | Traditional |
| Rain, Rain, Go Away | English nursery chant, 17th century |
| Twinkle, Twinkle, Little Star | French melody, 1761 |
| Yankee Doodle | Traditional, 18th century |

</details>

## Credits

Type is [Bodoni Moda](https://fonts.google.com/specimen/Bodoni+Moda), [Inter](https://fonts.google.com/specimen/Inter) and [Noto Music](https://fonts.google.com/noto/specimen/Noto+Music), loaded from Google Fonts on the first visit and kept for offline use after that.
