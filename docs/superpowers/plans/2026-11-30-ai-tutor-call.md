# Scenario calls with Renald — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the Video Call button into a three-screen practice — briefing, call, report — with a free-talk mode, entirely in the frontend.

**Architecture:** The call moves out of `AiTutor.tsx` into its own page file with three views picked from the path, the way every other flow in the slice is routed. All scenario copy, turn scripts and free-talk replies live in one data module. The report reads what it shows out of the query string, so nothing has to survive a navigation.

**Tech Stack:** Vite + React 19 + TypeScript, plain global CSS with the project's tokens, the hand-rolled history router, Playwright suites run against the dev server on 127.0.0.1:5287.

**Spec:** `docs/superpowers/specs/2026-11-30-ai-tutor-call-design.md`

## Global Constraints

- No backend, no speech recognition, no model, no websocket, no recording. The browser is never asked for microphone permission.
- Nothing in this feature changes XP, gems, streak or league standing.
- Plain global CSS with the tokens in `src/index.css`; no CSS modules. Every button is `.btn`; secondary moves are text buttons. White cards: `border: 2px solid #e4eaf0` and `box-shadow: 0 5px 0 #e7edf3`. Coloured cards: no border, `0 var(--lift-card) 0 <shade>`.
- Copy and data live in `src/data/*`; pages read them. Scripts are in English.
- Authoring rule: every entry in a scenario's `words` appears in at least one of that scenario's `turns[].say` lines.
- A scene is 4–6 turns. The task is done only when every turn was taken.
- Routes, exactly: `/ai-tutor/call` (briefing), `/ai-tutor/call/live?s=<id>`, `/ai-tutor/call/live?s=free&t=<topic>`, `/ai-tutor/call/report?s=<id>&turns=<n>&secs=<n>&said=<i,j>&t=<topic>`.

## Review Focus

1. `/ai-tutor/call/live?s=nonsense` — an unknown scenario id must land on the briefing, the way `/boost/payment?plan=nonsense` lands on "No plan chosen" (Task 5).
2. `/ai-tutor/call/report` with missing or non-numeric params (`turns=abc`) must go to the briefing, never render `NaN` (Task 7).
3. A free-talk topic that is 200 characters or contains `<b>` must render as text on one line, truncated, with no layout break (Task 6).
4. A signed-out visitor pressing "Start a call" on the home hero must be taken to the login form: none of the new screens carry `data-guest-ok` (Task 8).
5. The video failing mid-scene (`onError` → `failed`) must take the task strip and the turn counter with it — no "turn 3 of 5" over a dead call (Task 5).

---

### Task 1: Scenario data

**Files:**
- Create: `src/data/call.ts`
- Test: scratchpad `call.mjs` (new suite, section 1)

**Interfaces:**
- Produces: `type Band = 'beginner' | 'intermediate' | 'advanced'`; `type Turn = { renald: string; say: string }`; `type Scenario = { id: string; icon: string; title: string; task: string; band: Band; words: string[]; turns: Turn[]; closing: string; sounds: string[]; next: string }`; `scenarios: Scenario[]` (6, two per band); `scenarioById(id: string): Scenario | undefined`; `bandOf(levelName: string): Band`; `freeTalk: { label: string; placeholder: string; suggestions: string[]; replies: { match: RegExp; lines: string[] }[]; fallback: string[]; closing: string; next: string }`; `callCopy` for the three screens' fixed strings.
- `bandOf` reads `level.name` from `src/data/learning.ts` ("Intermediate 3" → `intermediate`), lower-cased first word, defaulting to `intermediate`.

- [ ] **Step 1: Write the failing test**

In a new `call.mjs`, a section that pulls the module through the dev server (Vite transpiles TS on request) and checks the shape:

```js
const data = await p.evaluate(() => import('/src/data/call.ts').then((m) => ({
  scenarios: m.scenarios, free: m.freeTalk.suggestions.length, band: m.bandOf('Intermediate 3'),
})))
ok('six scenarios ship', data.scenarios.length === 6)
ok('two per band', ['beginner','intermediate','advanced'].every((b) =>
  data.scenarios.filter((s) => s.band === b).length === 2))
ok('every scene is 4 to 6 turns', data.scenarios.every((s) => s.turns.length >= 4 && s.turns.length <= 6))
ok('every briefing word is sayable', data.scenarios.every((s) =>
  s.words.every((w) => s.turns.some((t) => t.say.toLowerCase().includes(w.toLowerCase())))))
ok('free talk offers six topics', data.free === 6)
ok('the account band is read off the level', data.band === 'intermediate')
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node call.mjs`
Expected: FAIL — the module does not exist.

- [ ] **Step 3: Write `src/data/call.ts`**

Six scenarios: beginner `greet` (say hello and your name) and `classroom`; intermediate `cafe` (order a coffee, ask the price) and `directions`; advanced `doctor` and `interview`. Each carries 4–6 turns of Renald's line plus the line offered to the learner, the closing line, two pronunciation notes and one next step. Keep the word chips to four or five per scene, and make sure each appears in a `say` line.

- [ ] **Step 4: Run it and watch it pass**

Run: `node call.mjs` — Expected: PASS on all six checks.

- [ ] **Step 5: Commit** — `git add src/data/call.ts && git commit -m "Add the scenario data for calls with Renald"`

---

### Task 2: Move the call screen into its own file, unchanged

**Files:**
- Create: `src/pages/Call.tsx`, `src/pages/Call.css`
- Modify: `src/pages/AiTutor.tsx` (delete the `Call` component, `CallState`, `Mood`, `clips`, `clock`), `src/pages/AiTutor.css` (cut the `.call*` rules), `src/App.tsx`
- Test: scratchpad `call.mjs` section 2

**Interfaces:**
- Produces: `export function Call({ step, search, onNavigate }: { step: CallStep; search: string; onNavigate: (to: string) => void })` and `export type CallStep = 'brief' | 'live' | 'report'`. In this task only `'live'` renders; the other two fall through to it.
- `App.tsx`: `tutorStep` keeps `'hub' | 'chat'`; a new `callStep` is `path.startsWith('/ai-tutor/call')` resolved by tail — `/live` → `'live'`, `/report` → `'report'`, else `'brief'`. `isBare` and `isLearning` include `callStep !== null`.

- [ ] **Step 1: Write the failing test** — section 2 asserts the move changed nothing: `/ai-tutor/call` still rings (`.call--calling`), reaches `.call--live` within 5s, the mic button toggles `.call__btn--mic.is-on`, and hang up returns to `/ai-tutor`.

- [ ] **Step 2: Run it** — Expected: PASS before the move (it describes today's behaviour). Note the pass; it is the baseline.

- [ ] **Step 3: Move the code** — the component and its CSS move verbatim; only the import paths and the export change.

- [ ] **Step 4: Run it again** — Expected: the same section still passes, plus `npx tsc -b --noEmit` and `npx oxlint src` clean.

- [ ] **Step 5: Commit** — `git commit -m "Move the call screen into its own page file"`

---

### Task 3: The briefing

**Files:**
- Modify: `src/pages/Call.tsx` (add `Briefing`), `src/pages/Call.css`
- Test: `call.mjs` section 3

**Interfaces:**
- Consumes: Task 1's `scenarios`, `scenarioById`, `bandOf`, `callCopy`; `level` and `ongoingCourses` from `src/data/learning.ts`.
- Produces: `/ai-tutor/call` renders `.cbrief`; "Start the call" navigates to `/ai-tutor/call/live?s=<id>`.

- [ ] **Step 1: Write the failing test**

```js
ok('the briefing names the scene', (await text(p, '.cbrief__title')).includes('Order a coffee'))
ok('and the level it belongs to', (await text(p, '.cbrief__where')).includes('Intermediate 3'))
ok('and the course being worked on', (await text(p, '.cbrief__where')).includes('Rescue the Barn!'))
ok('the words are on the card', await p.locator('.cbrief__word').count() >= 4)
await p.locator('.cbrief__more').click()
ok('picking another shows all six', await p.locator('.cbrief__option').count() === 6)
ok('grouped by level', await p.locator('.cbrief__group').count() === 3)
ok('the account band comes first',
  (await p.locator('.cbrief__group').first().innerText()).includes('Intermediate'))
await p.locator('.cbrief__option').first().click()
ok('choosing one swaps the card', ...)
await p.locator('.cbrief__start').click()
ok('Start the call opens the live screen', where(p) === '/ai-tutor/call/live' && search(p) === '?s=cafe')
```

- [ ] **Step 2: Run it** — Expected: FAIL, `.cbrief__title` never appears.

- [ ] **Step 3: Implement `Briefing`** — the first scenario of the account's band is the one shown on arrival (deterministic). `.cbrief__more` toggles the list of all six, grouped under three headings with the account's band first; choosing one replaces the shown scenario without leaving the screen. White card, house style.

- [ ] **Step 4: Run it** — Expected: PASS.

- [ ] **Step 5: Commit** — `git commit -m "Add the call briefing"`

---

### Task 4: Free talk card

**Files:** Modify `src/pages/Call.tsx`, `src/pages/Call.css`; test `call.mjs` section 4

**Interfaces:** Consumes `freeTalk`. Produces `/ai-tutor/call/live?s=free&t=<topic>`.

- [ ] **Step 1: Write the failing test**

```js
await p.locator('.cbrief__free').click()
ok('the free talk card opens', await p.locator('.cfree').count() === 1)
ok('Start is held back until there is a topic', await p.locator('.cfree__start').isDisabled())
await p.locator('.cfree__dice').click()
const topic = await p.locator('.cfree__input').inputValue()
ok('the dice fills in a suggestion', freeSuggestions.includes(topic), topic)
await p.locator('.cfree__start').click()
ok('it opens the call with the topic', search(p) === `?s=free&t=${encodeURIComponent(topic)}`)
```

- [ ] **Step 2: Run it** — Expected: FAIL.
- [ ] **Step 3: Implement the free-talk card** — text field, dice button, the six suggestions as chips that fill the field, Start disabled while the field is empty.
- [ ] **Step 4: Run it** — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Add free talk to the call briefing"`

---

### Task 5: Task strip, tappable lines, turn taking

**Files:** Modify `src/pages/Call.tsx` (the `Live` view), `src/pages/Call.css`; test `call.mjs` section 5

**Interfaces:** Produces the report URL: `/ai-tutor/call/report?s=<id>&turns=<n>&secs=<n>&said=<comma-separated turn indexes>`.

- [ ] **Step 1: Write the failing test**

```js
// the ring still happens, and the strip waits for it
ok('no task strip while it rings', await p.locator('.clive__strip').count() === 0)
await live(p)
ok('the strip names the task', (await text(p, '.clive__strip')).includes('Order a coffee'))
ok('and counts the turns', (await text(p, '.clive__count')).trim() === 'turn 1 of 5')
ok('Renald opens the scene', (await text(p, '.clive__line')).length > 0)
await p.locator('.clive__chip').click()
ok('tapping the line marks it', await p.locator('.clive__chip.is-said').count() === 1)
await mic(p); await mic(p)
ok('the mic moves the turn on', (await text(p, '.clive__count')).trim() === 'turn 2 of 5')
ok('tapping does not move the turn on', ...)   // tap only, count unchanged
// walk the scene out
ok('the last turn offers the report', (await text(p, '.clive__end')).includes('See how you did'))
await p.locator('.clive__end').click()
ok('which carries what happened', /\/report\?s=cafe&turns=5&secs=\d+&said=0/.test(url(p)))
// edges
ok('an unknown scenario goes back to the briefing', ...)   // ?s=nonsense
ok('hanging up mid-ring goes back to the briefing', ...)
ok('a failed video drops the strip', ...)                  // force onError
```

- [ ] **Step 2: Run it** — Expected: FAIL.
- [ ] **Step 3: Implement** — the strip (icon, title, counter) renders only in the `live` state; `.clive__chip` toggles into `is-said` and records the turn index; the mic advances the turn and swaps Renald's line; after the last turn the closing line shows and the end button becomes "See how you did". `?s=` unknown or absent → `onNavigate('/ai-tutor/call')`. Hanging up while `calling` or `failed` → the briefing.
- [ ] **Step 4: Run it** — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Give the call a task, turns and lines to say"`

---

### Task 6: Free talk inside the call

**Files:** Modify `src/pages/Call.tsx`, `src/pages/Call.css`; test `call.mjs` section 6

- [ ] **Step 1: Write the failing test**

```js
ok('the strip shows the topic', (await text(p, '.clive__strip')).includes('football'))
ok('free talk has no turn counter', await p.locator('.clive__count').count() === 0)
ok('and no lines to read', await p.locator('.clive__chip').count() === 0)
await mic(p); await mic(p)
const first = await text(p, '.clive__line')
await mic(p); await mic(p)
ok('Renald does not repeat himself', (await text(p, '.clive__line')) !== first)
ok('a topic he knows gets a matching reply', ...)       // t=food
ok('the end button says End call', (await text(p, '.clive__end')).includes('End call'))
ok('a 200-character topic stays on one line', ...)      // height unchanged, text truncated
ok('markup in a topic is shown as text', (await text(p, '.clive__strip')).includes('<b>'))
```

- [ ] **Step 2: Run it** — Expected: FAIL.
- [ ] **Step 3: Implement** — the topic is matched once against `freeTalk.replies`; its `lines` are spoken one per turn and cycle; no match falls back to `freeTalk.fallback`. No counter, no chips. The strip truncates with `text-overflow: ellipsis`.
- [ ] **Step 4: Run it** — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Let the call take a topic of its own"`

---

### Task 7: The report

**Files:** Modify `src/pages/Call.tsx` (add `Report`), `src/pages/Call.css`; test `call.mjs` section 7

- [ ] **Step 1: Write the failing test**

```js
// a full run
ok('it says the task was done', (await text(p, '.creport__task')).includes('You ordered the coffee'))
ok('it reports the length', /\d+ (minute|second)/.test(await text(p, '.creport__meta')))
ok('the words tapped are ticked', await p.locator('.creport__word.is-used').count() === 2)
ok('the ones not tapped are not', (await text(p, '.creport__words')).includes('not this time'))
ok('the sounds come from the scene', await p.locator('.creport__sound').count() === 2)
ok('the pronunciation notes are marked as examples',
  (await text(p, '.creport__note')).includes('example'))
// a short run
ok('stopping early is said plainly', (await text(p, '.creport__task')).includes('2 of 5'))
// free talk
ok('free talk reports its topic', (await text(p, '.creport__task')).includes('football'))
ok('and claims nothing about sounds', await p.locator('.creport__sound').count() === 0)
// junk
ok('a report with no call behind it goes to the briefing', ...)   // no params, and turns=abc
ok('nothing ever renders NaN', !(await p.locator('body').innerText()).includes('NaN'))
// buttons
ok('Practise again returns to this scene\'s briefing', ...)
ok('Back to tutor leaves the flow', where(p) === '/ai-tutor')
```

- [ ] **Step 2: Run it** — Expected: FAIL.
- [ ] **Step 3: Implement `Report`** — every value is parsed from the query string; a missing `s`, a `turns` that is not a number, or an unknown scenario navigates to `/ai-tutor/call`. Word ticks come from `said` indexes mapped through `turns[].say`. Free talk renders the short variant.
- [ ] **Step 4: Run it** — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Add the report at the end of a call"`

---

### Task 8: The ways in, and the promise on the home page

**Files:** Modify `src/data/practice.ts` (`hero.lead`), `src/pages/AiTutor.tsx` (hub card copy if it promises correction), `src/pages/Call.css` (phone rules); test `call.mjs` sections 8–9; re-run every suite

- [ ] **Step 1: Write the failing test**

```js
ok('the home page no longer promises live correction',
  !(await text(p, '.hero2 p')).includes('while you are still saying it'))
ok('the hero still reaches the briefing', where(p) === '/ai-tutor/call')
ok('a guest is sent to log in instead', where(p) === '/login')          // member: false
// phone
ok('the briefing card fits a 390px screen', card.width <= 390 - 32)
ok('the chip wraps instead of overflowing', ...)
ok('the report buttons stack', ...)
// reduced motion
ok('nothing on the new screens animates for reduced motion', ...)
```

- [ ] **Step 2: Run it** — Expected: FAIL on the hero line.
- [ ] **Step 3: Implement** — rewrite `hero.lead` to describe what the flow does ("Pick a scene, talk it through, and see what to practise."); add the phone and reduced-motion rules.
- [ ] **Step 4: Run everything** — `npx tsc -b --noEmit`, `npx oxlint src`, `npm run build`, then `call splash lang fl2 prof gate ob au2 pay res`. Expected: all green; `ob`'s two Lottie checks are known to flake when suites share the machine, so re-run it alone if they trip.
- [ ] **Step 5: Commit** — `git commit -m "Point the home page at the new call flow"`

---

## Self-review notes

- Spec coverage: briefing (T3), free talk card (T4), call additions (T5, T6), report (T7), data and authoring rule (T1), routing and full-screen (T2), hero copy (T8). The scenario copy, mascot art, "Pick another" as list vs dropdown and the CSS details are left to the builder, as the spec says.
- The five Review Focus items are owned by Tasks 5, 7, 6, 8 and 5 respectively.
- Names used across tasks: `CallStep`, `scenarioById`, `bandOf`, `freeTalk`, `.cbrief*`, `.cfree*`, `.clive*`, `.creport*`.
