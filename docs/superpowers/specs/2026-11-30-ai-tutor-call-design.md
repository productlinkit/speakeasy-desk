# Scenario calls with Renald — design

Date: 2026-11-30
Status: proposed, awaiting approval
Scope: the desktop slice (`speakeasy-desk`), frontend only

## Intent, and why

Today the Video Call button drops the learner straight into a ringing
screen. Three seconds later Renald is on, and then nothing: there is no task,
no reason to open your mouth, and nothing to show when you hang up. The chat
beside it is the opposite — it opens by asking which language you want and
offers topics to work on.

This gives the call the same spine the chat has, but out loud:

1. a short **briefing** that names what you are about to do and the words you
   will need,
2. the **call** itself, with Renald playing the other person in a small
   everyday scene (ordering a coffee, asking for directions),
3. a **report** at the end that says what went well and what to practise.

Plus a second way in for when the learner just wants to talk: **free talk**,
where they name the topic themselves or press a dice for one.

This is a preview. No backend, no speech recognition, no model: every reply
is scripted. The point is to see and judge the whole shape before anyone
pays to build the real thing.

## Goals

- Briefing → Call → Report, three screens, one continuous flow.
- The scenario is matched to where the learner actually is, and the briefing
  shows the handful of words the scene uses before a word is spoken.
- Free talk, with the learner's own topic or a random one.
- A report a child can read: task done or not, words they used, two or three
  sounds to practise, one thing to do next.
- The whole flow works end to end in the browser, with nothing behind it.

## Non-goals

- Speech recognition, pronunciation scoring, recording, a live model, a
  websocket. The mic button is a turn-taking control, not a microphone.
- Changing XP, gems, streak or league standing. A preview that hands out XP
  would be lying about something the learner cares about.
- Touching the chat screen, or the tutor hub beyond the one card that leads
  into this flow.
- Writing scenarios for every language on the account (see Constraints).

## Anti-goals — what would make this a failure even if it shipped

- **Correcting mid-sentence.** A child who is stopped every time they slip
  stops talking. Renald answers in the right words instead of pointing at the
  wrong ones; detailed correction waits for the report.
- **A score like "Fluency 87%".** We cannot measure that, and a number like
  that tells a child nothing they can act on.
- **A scene built from words the learner has never met.** The briefing exists
  to make that impossible to miss.
- **A briefing long enough to read instead of talk.** One card, six words,
  one button.

## Constraints

- **House style.** Plain global CSS with the project's tokens, no CSS
  modules. Every button is `.btn`, with text buttons for secondary moves.
  Coloured cards carry a ledge and no border; white cards have the 2px
  `#e4eaf0` border and the `0 5px 0 #e7edf3` shadow. Copy and data live in
  `src/data/*`; pages read them.
- **The router** is the hand-rolled one: a path, a search string, `navigate`.
  New screens are steps derived from the path in `App.tsx`, as every other
  flow in the slice is.
- **The call screen already exists** (`src/pages/AiTutor.tsx`): states
  `calling → live → failed`, the three clips `idle / listening / talking`, the
  mic toggle, the timer, hang up. This design adds to it and does not rebuild
  it.
- **The courses in this slice are story-grammar courses** — "Rescue the
  Barn!", "The Industrial Revolution" — and the account sits at level
  "Intermediate 3". There is no "Buying & Prices" course here, so a scenario
  cannot honestly claim to come from one. **My call:** scenarios carry a level
  band, the briefing names the level and the course the learner is mid-way
  through, and the scenario is chosen from the band. If the real product later
  keys scenarios to curriculum courses, only the picker changes.
- **Language.** Renald speaks English in the slice today, whatever language
  the account is learning. The scripts stay English, and the briefing names
  the account's language. Writing a scene per language is out of scope and
  listed as a known gap.

## Approaches considered

| | What it is | Why not |
|---|---|---|
| **A. Briefing → Call → Report** *(chosen)* | A card before the call names the scene, the course and the words; free talk sits beside it as the second choice | — |
| B. Everything inside the call | Renald asks "coffee practice, or free talk?" in a bubble once connected | The learner chooses while already on air, and there is nowhere to show the words before they are needed — which is the one thing keeping a scene inside what they know |
| C. Two buttons on the hub | The Video Call card splits into "Scenario" and "Free talk", both ringing straight away | Cheapest, but the briefing disappears with it, and the scene is invisible until you are in it |

A was chosen because the briefing is not an extra screen to be trimmed: it is
where the scope rule becomes visible, and where free talk gets a proper place
rather than a stray button.

## The design

### Routes

| Path | Screen |
|---|---|
| `/ai-tutor/call` | Briefing (the new landing point; the home hero and the hub card both lead here) |
| `/ai-tutor/call/live?s=<id>` | The call, running scenario `<id>` |
| `/ai-tutor/call/live?s=free&t=<topic>` | The call, free talk about `<topic>` |
| `/ai-tutor/call/report?s=<id>&turns=<n>&secs=<n>&said=<i,j>&t=<topic>` | The report |

The report reads everything it shows out of the query string: turns taken,
seconds on the call, the indexes of the lines the learner tapped, and the
free-talk topic. That is a decision, not an accident — a report URL that is
refreshed, typed or shared still renders exactly what it rendered before,
and the Playwright suite can open one directly. A report with no usable
parameters sends the learner back to the briefing rather than inventing a
call that never happened.

Full-screen, like the call is today: no sidebar, no tab bar.

### 1. Briefing

```
┌──────────────────────────────────────────────┐
│  ← Back                                      │
│                                              │
│   ☕  Order a coffee                          │
│   Renald is the barista. Order one coffee    │
│   and ask what it costs.                     │
│                                              │
│   Intermediate 3 · while you are on          │
│   "Rescue the Barn!"                         │
│                                              │
│   Words you will use                         │
│   ┌────────┐┌──────────┐┌────────┐           │
│   │ coffee ││ how much ││ please │  …        │
│   └────────┘└──────────┘└────────┘           │
│                                              │
│   [ Start the call ]        Pick another ▾   │
│                                              │
│   ── or ──                                   │
│   Just want to talk? → Free talk             │
└──────────────────────────────────────────────┘
```

- One scenario is offered at a time: the first of the learner's level band,
  always the same one on arrival, so "Practise again" and the tests both have
  something stable to point at.
- **"Pick another" lists all six scenes**, grouped under their level, with the
  learner's own band first and the others labelled by level. Scope lock still
  governs what is *offered* — the preview just does not hide the rest, because
  judging the whole shape is the point of building it.
- The word chips are the scene's vocabulary, taken from the scenario data.
- "Free talk" opens the free-talk card (below) in place of the scenario card.

### 2. Free talk card

```
   💬  Free talk
   What do you want to talk about?
   [ my cat                                   ]  🎲
   Suggestions: food · holidays · football · school
   [ Start the call ]
```

- The dice fills the field with one of the suggestions at random.
- Empty field: the button stays disabled, with "Pick something to talk about"
  under it, the way the wizard holds Next back.

### 3. The call

The screen as it is today, plus three things:

```
┌──────────────────────────────────────────────┐
│  ☕ Order a coffee          turn 2 of 5      │  ← task strip
│                                              │
│            [ Renald, video ]                 │
│                                              │
│  "Hi! What can I get you today?"             │  ← what Renald just said
│                                              │
│  Try saying                                  │
│  ┌──────────────────────────────────┐        │
│  │ Can I have a coffee, please?     │        │  ← suggestion chip
│  └──────────────────────────────────┘        │
│                                              │
│        🎤 hold to speak      ☎ end           │
└──────────────────────────────────────────────┘
```

- **The suggestion chip is tappable.** Tapping it means "this is what I am
  going to say": it lights up and is remembered for the report. Tapping does
  **not** advance the turn — the mic does. A turn taken without tapping still
  counts as a turn, and that line is reported as "not this time".
- **Turn taking.** Pressing the mic means "I am speaking": Renald goes to the
  `listening` clip. Pressing it again means "done": he goes to `talking`,
  his next scripted line appears, and the turn counter advances.
- **The ring stays.** "Start the call" rings for the 3.2s the screen already
  rings for; the task strip, the chip and the counter appear once it is live.
  Hanging up while it is still ringing, or from the `failed` state, goes back
  to the briefing: no call happened, so there is nothing to report.
- **A scene is four to six turns.** After the last one Renald closes the scene
  ("Here you go. Enjoy!") and the end button becomes **See how you did**,
  which goes to the report.
- Hanging up early also goes to the report, with the turns actually taken.
- **Free talk** uses the same screen with the task strip showing the topic.
  Its replies are **not** the chat's: those are 150-word markdown answers with
  headings and bullet lists, which nobody says out loud. `call.ts` carries its
  own bank of short spoken lines, matched on the topic by keyword the way the
  chat matches, and cycled turn by turn so Renald does not repeat himself.
  No script, so no turn counter and no suggestion chips — just the topic, the
  replies and the mic. The end button reads **End call**.
- Nothing about the mic is faked beyond this: the browser is never asked for
  microphone permission, because nothing is recorded.

### 4. The report

```
┌──────────────────────────────────────────────┐
│            🦊  Nice work!                    │
│                                              │
│   ✓ You ordered the coffee                   │
│   🕐 2 minutes 10 seconds · 5 turns          │
│                                              │
│   Words you used                             │
│   coffee ✓   please ✓   how much ✓           │
│   thank you — not this time                  │
│                                              │
│   Practise these sounds                      │
│   • "please" — the long ee                   │
│   • "how much" — say the h                   │
│                                              │
│   Next: try the same scene without the        │
│   suggestion chips.                          │
│                                              │
│   [ Practise again ]     Back to tutor       │
└──────────────────────────────────────────────┘
```

- Everything on it is either measurable in the preview or written into the
  scenario data. Measured: turns taken, how long the call lasted, and which
  lines the learner tapped. Authored: the sounds and the next step. No
  invented percentage, and nothing claiming to have heard anything.
- **"Words you used" comes from the tapped lines.** Each word chip on the
  briefing is ticked when a line carrying that word was tapped during the
  call. This puts one rule on whoever writes the scenarios: **every word in
  `words` must appear in at least one `turns[].say` line**, or it can never be
  ticked. The validation script checks it.
- **The task counts as done only when every turn was taken.** Anything less is
  the "stopped early" report, which names the number: "You stopped after 2 of
  5 turns."
- **Free talk gets a shorter report**: the topic, the length, the turns, and
  one next step written for free talk. No word ticks and no sounds — there is
  no script behind them, so there is nothing honest to put there.
- **Honesty note:** the "sounds to practise" line is scenario copy, not a
  measurement. The report carries one quiet line saying the pronunciation
  notes are examples — this is a preview, not a judgement of the learner.
- A call ended early says so: "You stopped after 2 turns — the coffee is still
  on the counter," with the same Practise again button.
- Free talk reports the topic, the length and the words used; no task line.

### Data

New `src/data/call.ts`:

```ts
export type Band = 'beginner' | 'intermediate' | 'advanced'

export type Turn = {
  /** what Renald says */
  renald: string
  /** the line offered to the learner for this turn */
  say: string
}

export type Scenario = {
  id: string            // 'cafe'
  icon: string          // '☕'
  title: string         // 'Order a coffee'
  task: string          // 'Order one coffee and ask what it costs.'
  band: Band
  words: string[]       // the chips on the briefing
  turns: Turn[]         // 4–6
  closing: string       // Renald's last line
  sounds: string[]      // for the report
  next: string          // the one next step
}
```

Six scenarios to start: two per band. Intermediate gets the café and asking
for directions, since that is where the account sits.

Authoring rule enforced by the test suite: every entry in `words` appears in
at least one `turns[].say` of its own scenario.

Free talk: a `freeTalk` object with the field label, six suggestions, the
closing copy, the one next step its report shows, and the bank of short
spoken replies:

```ts
export const freeTalk = {
  label: 'What do you want to talk about?',
  suggestions: ['food', 'holidays', 'football', 'school', 'my pet', 'music'],
  /** first match wins, the way the chat's bank works */
  replies: { match: RegExp; lines: string[] }[]
  fallback: string[]
  next: string
}
```

### Wiring

- `App.tsx` gains the call steps beside the existing `tutorStep`.
- The hub card and the home hero keep pointing at `/ai-tutor/call`, which is
  now the briefing. Nobody loses their way in.
- The hero's line ("he corrects you while you are still saying it") contradicts
  the anti-goal above and gets rewritten to match what happens.

### Tests

A Playwright suite `call.mjs` in the scratchpad, alongside the others:
briefing shows the scene and its words; Start the call reaches the call with
the right scenario; a full run of turns reaches the report with the task
marked done; hanging up early reports the shorter run; free talk needs a topic,
the dice fills it, and the topic rides into the call and the report; the back
arrow and both report buttons go where they say; the phone layout; reduced
motion.

## Settled in review

A reviewer read this document before it was handed over. Two things came back
to the author of the feature and were answered by them: the report's
"Words you used" is driven by **tapping the suggestion line** (the honest
option — we know what the learner chose to say, and claim nothing about how
it sounded), and the briefing **shows all six scenarios**, grouped by level,
rather than hiding the four outside the learner's band.

The rest were settled by me and are written into the sections above: report
state travels in the query string; the ring stays and the task strip waits
for the live state; hanging up mid-ring returns to the briefing; the task is
done only on a full set of turns; free talk gets its own short spoken-line
bank instead of the chat's markdown; and the free-talk report drops the word
ticks and the sounds.

Mechanical, decided without asking: `tutorStep` in `App.tsx` currently tests
`path.endsWith('/call')`, so the new sub-paths need the same
`startsWith` + tail treatment every other flow uses; `search` has to be
passed down to `AiTutor`; the briefing and report join the call in the
full-screen branch; the band comes from `level.name` in `data/learning.ts`
("Intermediate 3" → `intermediate`) and the named course from the first
unfinished `ongoingCourses` entry; and `hero.lead` in `data/practice.ts`
("he corrects you while you are still saying it") is rewritten, because it
promises exactly the behaviour the anti-goals rule out.

## Left to the builder

- Exact copy for the six scenarios, and which mascot art each screen uses.
- Whether the briefing's "Pick another" is a dropdown or an expanding list.
- CSS details: spacing, how the task strip sits over the video, the report's
  card rhythm.
- Where "Practise again" lands: the same scene's briefing is the obvious
  choice.
