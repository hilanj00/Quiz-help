# Deck Exam Prep

A simple practice-test website for the USCG Navigation Rules (International & Inland), using the
U.S. Maritime Academy "Rules of the Road" practice problems.

## Use it

- Open `index.html` in a browser, or open the single-file version `dist/quiz.html`.
- Pick sections, Practice mode (answer shown after each question) or Exam mode (answers at the end),
  and how many questions.
- Missed questions are remembered in your browser so you can retake just those.
- **Tip** (or press T) explains the rule behind a question and can cross out up to two wrong answers.
- After you answer, **Remember** shows a tip written for that question (`data/explain-rules.js`).
- Each tip also says **why the rule exists** (`MNEMONIC_WHY` in `data/mnemonics.js`).
- Each question also shows a **Mnemonic** device for the fact it tests (`data/mnemonics.js`); all of them are on the Memory tricks page.
- **Memory tricks** lists a short saying for every rule. Tips and tricks live in `data/tips.js`.

## Sections so far (519 questions)

| Section | File |
| --- | --- |
| Rules 1–9 (Both, Inland only, International only) | `data/rules-01-09.js` |
| Rules 10–19 (Both, Rule 10 TSS, Inland only) | `data/rules-10-19.js` |
| Lights & Shapes, #144–224 | `data/lights-shapes.js` |
| Lights & Shapes, #225–321, plus International only and Inland only | `data/lights-shapes-2.js` |
| Sound & Light Signals, #322–415, plus International only and Inland only | `data/sound-signals.js` |
| Annexes & distress signals, #416–436 | `data/annexes.js` |
| General Questions, Lights in Diagrams, Sound Signals in Diagrams | `data/diagrams.js` |

All answers come from the book's answer keys. Questions that refer to a book diagram show a redrawn copy of
that diagram (`data/diagram-art.js`). Lights & Shapes #276–297 (pages 62–63) are not
in yet.

## Lights & Shapes game

`game.js` draws each vessel's lights (from ahead, both sides and astern) and day shapes, with a
Learn deck and quick 10-round games, plus Learn the sounds (a decision guide and charts: in-sight signals
with International and Inland side by side, fog whistles vs bells, sound equipment; `SIGHT_ROWS`,
`FOG_MOVING`, `FOG_PARKED`) and a sound quiz (`SOUNDS`). Vessel patterns and sayings are in the `VESSELS` list at the top.

## Subjects

Tabs at the top switch between Rules of the Road, Deck Safety, Navigation General and Deck General
(`data/subjects.js`, which also sets each module's passing score: 90% for Rules, 70% for the rest).
Deck Safety has the 50-question Practice Deck Safety Exam with the book's key (`data/deck-safety.js`). Deck General has the 50-question Practice Deck General Exam with the book's key (`data/deck-general.js`).
Navigation General has the 50-question Sample Navigation General Exam with the book's key
(`data/nav-general.js`). To add more, add sections to
`data/deck-safety.js`, `data/nav-general.js` and `data/deck-general.js` with the matching `subject`.

## Sample exams

`data/sample-exams.js` holds the book's Sample Rules of the Road Exams 1 and 2 (50 and 49 questions,
book keys). They're marked `exam: true`: in Exam mode the Rules of the Road tab lists only these.

## Adding questions

Each question is one line in a `data/*.js` file:

```js
[number, "Rule 14", "Question text", ["A text", "B text", "C text", "D text"], "B", {diagram: true, note: "optional"}],
```

After editing, rebuild the single-file version with `python3 build.py`.
