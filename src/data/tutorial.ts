// The tutorial that opens a unit: three cards before the five rounds.
//
// Sample content. "Rescue the Barn!" is written out in full as the one worked
// example; every other unit falls back to the generic walkthrough, which says
// the same things about whatever unit it is opened for rather than inventing
// words that unit does not teach.
import { units } from './path'

export type TutorialStep = {
  /** the heading on the card */
  title: string
  /** one short paragraph under it */
  body: string
  /** the words this unit teaches, shown as chips on the step that lists them */
  words?: string[]
  /** one line the learner will be able to say by the end */
  say?: string
  /** what the button at the bottom of this step reads */
  cta: string
}

export type Tutorial = {
  unitId: string
  unitTitle: string
  steps: TutorialStep[]
}

export const tutorialCopy = {
  kicker: 'Tutorial',
  step: (n: number, of: number) => `Step ${n} of ${of}`,
  back: 'Back',
  /** the last step hands over to the first round */
  start: 'Start Round 1',
  wordsHead: 'Words in this unit',
  sayHead: 'By the end you can say',
}

/** the worked example: the unit the account is part-way through */
const barn: Tutorial = {
  unitId: 'rescue-the-barn',
  unitTitle: 'Rescue the Barn!',
  steps: [
    {
      title: 'A storm is coming',
      body: 'The river is rising and the barn is full of animals. Over five rounds you will help get everyone out — and learn how to talk about things that already happened while you do it.',
      cta: 'What will I learn?',
    },
    {
      title: 'Words you will need',
      body: 'Every round uses these. You do not have to remember them now — they come back in each round until they stick.',
      words: ['the barn', 'the flood', 'to rescue', 'we moved', 'safe'],
      cta: 'Show me an example',
    },
    {
      title: 'Past tense, in one line',
      body: 'English puts the “already happened” into the verb: move becomes moved, open becomes opened. That is the whole job of this unit.',
      say: 'We moved the animals and the barn was safe.',
      cta: tutorialCopy.start,
    },
  ],
}

/** everything else: the same shape, filled in from the unit itself */
function generic(unitId: string, unitTitle: string, blurb: string): Tutorial {
  return {
    unitId,
    unitTitle,
    steps: [
      {
        title: 'What this unit is about',
        body: blurb,
        cta: 'How does it work?',
      },
      {
        title: 'Five rounds, then a call',
        body: 'Each round is a short set of questions. When all five are done, Renald calls you and you say it out loud — that is where it turns into speaking.',
        words: ['five rounds', 'one call', 'no rush'],
        cta: 'Ready?',
      },
      {
        title: 'Take it slowly',
        body: 'A round is a few minutes. Doing one a day beats doing five in one sitting and forgetting them by Friday.',
        say: 'Start whenever you are ready.',
        cta: tutorialCopy.start,
      },
    ],
  }
}

/** the tutorial for a unit, or the generic one when it has none of its own */
export function tutorialFor(unitId: string | null): Tutorial {
  if (unitId === barn.unitId) return barn
  const unit = units.find((u) => u.id === unitId) ?? units.find((u) => u.id === barn.unitId)
  if (!unit) return barn
  return generic(unit.id, unit.title, unit.blurb)
}
