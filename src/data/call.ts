// Everything a call with Renald is made of: the scenes, the lines on both
// sides, and the copy the three screens print.
//
// Nothing here talks to anything. The call is a preview: Renald's replies are
// written, the learner's turn is a button press, and the report repeats what
// the call counted. No microphone is ever opened and no audio is recorded.
import { level } from './learning'

export type Band = 'beginner' | 'intermediate' | 'advanced'

export type Turn = {
  /** what Renald says when the turn opens */
  renald: string
  /** the line offered to the learner for this turn */
  say: string
}

export type Scenario = {
  id: string
  icon: string
  title: string
  /** what the learner is being asked to do, in one line */
  task: string
  band: Band
  /** the chips on the briefing. Each one appears in a turn's `say` line, or
      the report could never tick it */
  words: string[]
  turns: Turn[]
  /** Renald's last line, after the final turn */
  closing: string
  /** the unit a review scene belongs to; plain scenes have none */
  unit?: string
  /** what the report says when every turn was taken */
  done: string
  /** written, not measured: the report says so */
  sounds: string[]
  next: string
}

export const scenarios: Scenario[] = [
  {
    id: 'greet',
    icon: '👋',
    title: 'Say hello',
    task: 'Say hello to Renald and tell him your name.',
    band: 'beginner',
    words: ['hello', 'my name', 'thank you', 'goodbye'],
    turns: [
      { renald: 'Hello! I am Renald. Who are you?', say: 'Hello! My name is Hana.' },
      { renald: 'Nice to meet you, Hana. How are you today?', say: 'I am good, thank you.' },
      { renald: 'That is good to hear. Where are you from?', say: 'I am from Jakarta.' },
      { renald: 'Jakarta! A big city. See you next time?', say: 'Yes. Goodbye, Renald!' },
    ],
    closing: 'Goodbye, Hana. Come back soon!',
    done: 'You said hello and introduced yourself',
    sounds: ['"hello" — two beats, he-LLO', '"thank you" — the th is soft, not t'],
    next: 'Try the same hello without looking at the lines.',
  },
  {
    id: 'classroom',
    icon: '✏️',
    title: 'Ask for a pencil',
    task: 'Ask your classmate for a pencil and say thank you.',
    band: 'beginner',
    words: ['I need', 'pencil', 'please', 'thank you'],
    turns: [
      { renald: 'Good morning! Are you ready for class?', say: 'Yes, but I need a pencil.' },
      { renald: 'I have two. Do you want one?', say: 'Can I have a pencil, please?' },
      { renald: 'Here you are.', say: 'Thank you very much.' },
      { renald: 'You are welcome. Shall we start?', say: 'Yes, I am ready.' },
    ],
    closing: 'Great. Open your book at page one!',
    done: 'You asked for a pencil and said thank you',
    sounds: ['"pencil" — PEN-sil, not pen-SIL', '"please" — a long ee'],
    next: 'Ask for something else in the room: a book, a chair.',
  },
  {
    id: 'cafe',
    icon: '☕',
    title: 'Order a coffee',
    task: 'Order one coffee and ask what it costs.',
    band: 'intermediate',
    words: ['coffee', 'please', 'how much', 'thank you'],
    turns: [
      { renald: 'Hi! Welcome in. What can I get you today?', say: 'Can I have a coffee, please?' },
      { renald: 'Of course. Small or large?', say: 'A small one, please.' },
      { renald: 'One small coffee coming up.', say: 'How much is it?' },
      { renald: 'That is two dollars fifty.', say: 'Here you are. Thank you.' },
      { renald: 'Thank you! Would you like it to take away?', say: 'Yes, to take away, please.' },
    ],
    closing: 'Here you go. Enjoy your coffee!',
    done: 'You ordered the coffee and asked the price',
    sounds: ['"coffee" — CO-ffee, the first beat is louder', '"how much" — say the h in how'],
    next: 'Order the same coffee without the suggested lines.',
  },
  {
    id: 'directions',
    icon: '🗺️',
    title: 'Ask the way',
    task: 'Ask how to get to the station and say thank you.',
    band: 'intermediate',
    words: ['excuse me', 'station', 'how far', 'thank you'],
    turns: [
      { renald: 'You look lost. Can I help?', say: 'Excuse me, where is the station?' },
      { renald: 'It is straight ahead, then left at the lights.', say: 'How far is it from here?' },
      { renald: 'About ten minutes on foot.', say: 'Can I take a bus?' },
      { renald: 'Yes, the number six stops right there.', say: 'Thank you for your help.' },
    ],
    closing: 'No problem at all. Have a good trip!',
    done: 'You asked the way to the station',
    sounds: ['"excuse me" — ex-KYOOZ me', '"station" — the ti sounds like sh'],
    next: 'Ask the way to somewhere else: the market, the school.',
  },
  {
    id: 'doctor',
    icon: '🩺',
    title: 'At the doctor',
    task: 'Say what hurts and answer the doctor’s questions.',
    band: 'advanced',
    words: ['headache', 'since yesterday', 'medicine', 'appointment'],
    turns: [
      { renald: 'Good afternoon. What seems to be the problem?', say: 'I have a bad headache.' },
      { renald: 'I see. How long has it been going on?', say: 'Since yesterday morning.' },
      { renald: 'Any fever with it?', say: 'No fever, but I cannot sleep.' },
      { renald: 'Let us try something gentle first.', say: 'Do I need medicine for it?' },
      { renald: 'One tablet after meals, and drink more water.', say: 'Should I make another appointment?' },
    ],
    closing: 'Only if it is still there on Friday. Take care of yourself.',
    done: 'You explained what hurts and what you need',
    sounds: ['"headache" — HED-ake, the ea is short', '"medicine" — three beats, MED-i-sin'],
    next: 'Run the same visit, but describe a cough instead.',
  },
  {
    id: 'interview',
    icon: '💼',
    title: 'A job interview',
    task: 'Introduce yourself and say why you want the job.',
    band: 'advanced',
    words: ['experience', 'I am interested', 'team', 'start'],
    turns: [
      { renald: 'Thanks for coming in. Tell me about yourself.', say: 'I am a designer with three years of experience.' },
      { renald: 'What drew you to this role?', say: 'I am interested in the work your team does.' },
      { renald: 'What are you like to work with?', say: 'I like a small team and clear feedback.' },
      { renald: 'And when could you begin?', say: 'I can start next month.' },
      { renald: 'That works for us. Any questions for me?', say: 'What does the first week look like?' },
    ],
    closing: 'A lot of listening, and lunch with the team. We will be in touch!',
    done: 'You introduced yourself and said why you want the job',
    sounds: ['"experience" — ex-PEER-ience', '"interested" — three beats, IN-trest-ed'],
    next: 'Answer the same questions about a job you actually want.',
  },
]

/**
 * The scenes a unit ends on.
 *
 * These are not offered on the briefing — a review belongs to the unit that
 * earned it, and the map is what opens it. One is written out as a sample,
 * for "Rescue the Barn!"; the others borrow it until their own are written.
 */
export const reviews: Scenario[] = [
  {
    id: 'review-barn',
    icon: '🌊',
    title: 'Review: Rescue the Barn!',
    task: 'Tell Renald what happened at the barn, in the past tense.',
    band: 'intermediate',
    /** the unit the review belongs to, printed on the briefing */
    unit: 'Rescue the Barn!',
    words: ['the flood', 'we moved', 'the barn', 'safe'],
    turns: [
      { renald: 'I heard there was a storm at your farm. What happened?', say: 'The flood came and the barn was in danger.' },
      { renald: 'That sounds frightening. What did you do first?', say: 'We moved the animals to the hill.' },
      { renald: 'All of them?', say: 'Yes, we moved every animal before dark.' },
      { renald: 'And the barn itself?', say: 'The water stopped and the barn was safe.' },
      { renald: 'Well done. What would you do differently next time?', say: 'We would move the animals earlier.' },
    ],
    closing: 'That is the whole story, and all of it in the past tense. Nicely done.',
    done: 'You told the whole story in the past tense',
    sounds: ['"moved" — the ed is a soft d, not "mov-ed"', '"flood" — rhymes with blood, not food'],
    next: 'Tell the same story again without the suggested lines.',
  },
]

/** a scene by id: the six on offer, and the reviews the map opens */
export function scenarioById(id: string): Scenario | undefined {
  return scenarios.find((s) => s.id === id) ?? reviews.find((s) => s.id === id)
}

/** "Intermediate 3" is a level name; the scenes are sorted by the word in front */
export function bandOf(levelName: string): Band {
  const first = levelName.trim().split(/\s+/)[0]?.toLowerCase()
  return first === 'beginner' || first === 'advanced' ? first : 'intermediate'
}

/** the band the account is on, which decides what the briefing offers first */
export function currentBand(): Band {
  return bandOf(level.name)
}

export const bandLabel: Record<Band, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

/**
 * Free talk: no script, so Renald keeps a handful of short spoken lines per
 * topic and works through them. The chat's replies are 150-word markdown
 * answers with headings — nobody says those out loud.
 */
export const freeTalk = {
  label: 'What do you want to talk about?',
  placeholder: 'anything you like',
  suggestions: ['food', 'holidays', 'football', 'school', 'my pet', 'music'],
  replies: [
    {
      match: /\b(food|eat|cook|lunch|dinner)\b/i,
      lines: [
        'Food! Good choice. What did you eat today?',
        'That sounds nice. Do you cook it yourself?',
        'And what is the one dish you could eat every day?',
        'I would try that. Is it sweet or salty?',
      ],
    },
    {
      match: /\b(holiday|holidays|travel|trip|beach)\b/i,
      lines: [
        'Holidays are my favourite subject. Where did you go last?',
        'Nice. Who did you go with?',
        'What was the best part of the trip?',
        'And where would you like to go next?',
      ],
    },
    {
      match: /\b(football|soccer|sport|basketball|game)\b/i,
      lines: [
        'Football! Which team do you support?',
        'Good team. Do you play yourself, or only watch?',
        'What position do you like best?',
        'Tell me about the last match you saw.',
      ],
    },
    {
      match: /\b(school|class|teacher|homework|study)\b/i,
      lines: [
        'School it is. What subject do you like most?',
        'Why that one?',
        'And which one is the hardest for you?',
        'What did you do in class today?',
      ],
    },
    {
      match: /\b(pet|cat|dog|animal|bird)\b/i,
      lines: [
        'A pet! What is its name?',
        'Lovely. How old is it?',
        'What does it do that makes you laugh?',
        'Does it sleep in your room?',
      ],
    },
    {
      match: /\b(music|song|sing|guitar|piano|band)\b/i,
      lines: [
        'Music! What are you listening to these days?',
        'Good. Do you play an instrument?',
        'What song would you sing at a party?',
        'Tell me about the first song you loved.',
      ],
    },
  ] as { match: RegExp; lines: string[] }[],
  fallback: [
    'Tell me more about that.',
    'Interesting! Why do you like it?',
    'And when did that start?',
    'What would you say to a friend about it?',
  ],
  closing: 'I liked talking about that. Same time tomorrow?',
  next: 'Pick a scene next time and try it with the lines.',
}

/** the fixed words on the three screens */
export const callCopy = {
  briefTitle: 'Ready to practise?',
  wordsHead: 'Words you will use',
  start: 'Start the call',
  more: 'Pick another',
  freeWay: 'Just want to talk?',
  freeLink: 'Free talk',
  freeStart: 'Start the call',
  freeHint: 'Pick something to talk about',
  freeBack: 'Back to the scenes',
  back: 'Back',
  turn: (n: number, of: number) => `turn ${n} of ${of}`,
  say: 'Try saying',
  endScene: 'See how you did',
  endFree: 'End call',
  reportDone: 'Nice work!',
  reportShort: 'Good start!',
  wordsUsed: 'Words you used',
  notUsed: 'not this time',
  soundsHead: 'Practise these sounds',
  /** the one line that keeps the report honest */
  soundsNote: 'These are examples to try — this preview does not listen to you.',
  nextHead: 'Next',
  again: 'Practise again',
  toTutor: 'Back to tutor',
}
