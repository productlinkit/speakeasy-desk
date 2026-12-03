// The home screen is a learning path: every course from My Learning becomes a
// unit, and the lessons inside it become the nodes you walk down.
import { doneCourses, level, ongoingCourses, type Course } from './learning'

export type Tone = 'blue' | 'violet' | 'purple' | 'navy'
export type NodeKind = 'tutorial' | 'lesson' | 'call'
export type NodeState = 'done' | 'active' | 'locked'

export type PathNode = {
  id: string
  kind: NodeKind
  state: NodeState
  /** read out by screen readers and shown in the popover */
  label: string
}

export type Unit = {
  id: string
  /** the scene the review call at the end of the unit runs */
  review: string
  /** the number printed in the unit bar */
  index: number
  title: string
  blurb: string
  image: string
  progress: number
  tone: Tone
  nodes: PathNode[]
}

const tones: Tone[] = ['blue', 'violet', 'purple', 'navy']

/**
 * Every unit walks the same seven stops: a tutorial that says what the unit
 * is about, five rounds of questions, and a call with Renald at the end where
 * what was learnt has to come out of the learner's own mouth.
 */
const shape: { kind: NodeKind; label: string }[] = [
  { kind: 'tutorial', label: 'Tutorial' },
  { kind: 'lesson', label: 'Round 1' },
  { kind: 'lesson', label: 'Round 2' },
  { kind: 'lesson', label: 'Round 3' },
  { kind: 'lesson', label: 'Round 4' },
  { kind: 'lesson', label: 'Round 5' },
  { kind: 'call', label: 'Review call' },
]

/** the three most recent finished courses, then everything still in progress */
const recent = 3
const source: Course[] = [...doneCourses.slice(-recent), ...ongoingCourses]

function slug(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Which review scene a unit ends on. One is written for "Rescue the Barn!" as
 * a sample; every other unit borrows it until its own is written, rather than
 * ending on a call that does not exist.
 */
function reviewFor(_id: string) {
  return 'review-barn'
}

function build(): Unit[] {
  // only the first unfinished course gets an active node — the rest stay shut
  let opened = false

  return source.map((course, i) => {
    const id = slug(course.title)
    const finished = course.progress === 100
    const cleared = finished ? shape.length : opened ? -1 : Math.round((course.progress / 100) * shape.length)
    if (!finished && !opened) opened = true

    return {
      id,
      review: reviewFor(id),
      index: doneCourses.length - recent + i + 1,
      title: course.title,
      blurb: course.description,
      image: course.image,
      progress: course.progress,
      tone: tones[i % tones.length],
      nodes: shape.map((node, n) => ({
        id: `${id}-${n}`,
        kind: node.kind,
        label: node.label,
        state: n < cleared ? 'done' : n === cleared ? 'active' : 'locked',
      })),
    }
  })
}

export const units = build()

export const activeNode = units.flatMap((unit) => unit.nodes).find((node) => node.state === 'active')
export const activeUnit = units.find((unit) => unit.nodes.some((node) => node.state === 'active'))

/** "Intermediate 3" — printed above the unit title, like the section label in the app */
export const section = level.name

/** where a stop leads depends on what kind of stop it is */
export function destinationOf(unit: Unit, node: PathNode) {
  if (node.kind === 'tutorial') return `/tutorial?u=${unit.id}`
  if (node.kind === 'call') return `/ai-tutor/call?s=${unit.review}`
  return '/lesson-quiz'
}
