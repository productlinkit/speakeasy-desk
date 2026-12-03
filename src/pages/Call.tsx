// The call with Renald: a briefing, the call itself, and the report after it.
//
// Nothing here is live. The mic button is a turn-taking control, not a
// microphone: the browser is never asked for permission and nothing is
// recorded. Renald's lines come from `data/call.ts`.
import { useEffect, useRef, useState } from 'react'
import {
  type Band,
  type Scenario,
  type Turn,
  bandLabel,
  callCopy,
  currentBand,
  freeTalk,
  scenarioById,
  scenarios,
} from '../data/call'
import { level, ongoingCourses } from '../data/learning'
import { renald } from '../data/tutor'
import './Call.css'

export type CallStep = 'brief' | 'live' | 'report'

type Nav = (to: string, options?: { replace?: boolean }) => void

type CallState = 'calling' | 'live' | 'failed'
type Mood = 'idle' | 'listening' | 'talking'

const clips: Record<Mood, string> = {
  idle: '/assets/tutor/idle.mp4',
  listening: '/assets/tutor/listening.mp4',
  talking: '/assets/tutor/talking.mp4',
}

function Live({
  scene,
  topic,
  onBack,
  onDone,
}: {
  /** the scene being practised, or null when this is free talk */
  scene: Scenario | null
  topic: string
  onBack: () => void
  onDone: (turns: number, secs: number, said: number[]) => void
}) {
  const [state, setState] = useState<CallState>('calling')
  const [mood, setMood] = useState<Mood>('idle')
  const [mic, setMic] = useState(false)
  const [seconds, setSeconds] = useState(0)
  /** how many turns have been taken; it indexes the scene's lines */
  const [turn, setTurn] = useState(0)
  /** the turns whose offered line was tapped, which is all the report knows */
  const [said, setSaid] = useState<number[]>([])
  const connect = useRef<number | undefined>(undefined)
  const reply = useRef<number | undefined>(undefined)

  // free talk has no script: Renald works through the lines he keeps for the
  // topic and starts them again rather than running out
  const lines = freeLines(topic)
  const over = scene ? turn >= scene.turns.length : false
  const current = scene ? scene.turns[Math.min(turn, scene.turns.length - 1)] : null
  const spoken = scene
    ? over
      ? scene.closing
      : (current as Turn).renald
    : lines[turn % lines.length]

  /**
   * `fresh` is the first ring of a call. Picking a dropped call back up is
   * not: the turns already taken stay, so the seconds already spent have to
   * stay with them — a report of two turns in zero seconds is not a
   * measurement of anything.
   */
  const ring = (fresh = false) => {
    setState('calling')
    if (fresh) {
      setSeconds(0)
      setTurn(0)
      setSaid([])
    }
    setMic(false)
    setMood('idle')
    window.clearTimeout(connect.current)
    connect.current = window.setTimeout(() => setState('live'), 3200)
  }

  useEffect(() => {
    ring(true)
    return () => {
      window.clearTimeout(connect.current)
      window.clearTimeout(reply.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (state !== 'live') return
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [state])

  // the mic drives what Renald does: listening while you speak, then a reply.
  // Letting go is also what moves the scene on — there is nothing listening,
  // so the learner's own "I am done" is the only honest signal there is.
  const toggleMic = () => {
    window.clearTimeout(reply.current)
    if (mic) {
      setMic(false)
      setMood('talking')
      if (!scene || !over) setTurn((t) => t + 1)
      reply.current = window.setTimeout(() => setMood('idle'), 6000)
    } else {
      setMic(true)
      setMood('listening')
    }
  }

  /** tapping the offered line means "this is what I am going to say" */
  const tap = () => setSaid((list) => (list.includes(turn) ? list : [...list, turn]))

  return (
    <div className={`call call--${state}`}>
      {state === 'live' ? (
        <video
          key={mood}
          className="call__video"
          src={clips[mood]}
          poster="/assets/tutor/poster.webp"
          autoPlay
          loop
          muted
          playsInline
          onError={() => setState('failed')}
        />
      ) : (
        <img src={renald.avatar} alt="" className={`call__avatar${state === 'calling' ? ' is-ringing' : ''}`} />
      )}

      {state === 'live' && (
        <div className="clive__strip">
          <span className="clive__task">
            <span aria-hidden>{scene ? scene.icon : '💬'}</span> {scene ? scene.title : topic}
          </span>
          {scene && (
            <span className="clive__count">
              {callCopy.turn(Math.min(turn + 1, scene.turns.length), scene.turns.length)}
            </span>
          )}
        </div>
      )}

      <div className="call__hud">
        {state === 'live' && (
          <div className="clive__talk">
            <p className="clive__line">{spoken}</p>
            {scene && !over && current && (
              <>
                <p className="clive__sayHead">{callCopy.say}</p>
                <button
                  type="button"
                  className={`clive__chip${said.includes(turn) ? ' is-said' : ''}`}
                  aria-pressed={said.includes(turn)}
                  onClick={tap}
                >
                  {current.say}
                </button>
              </>
            )}
          </div>
        )}

        <div className="call__meta">
          {state !== 'live' && <p className="call__name">{renald.name}</p>}
          {state === 'calling' && (
            <p className="call__line">
              Calling<span className="call__dots" aria-hidden><i /><i /><i /></span>
            </p>
          )}
          {state === 'failed' && (
            <p className="call__line">Can&apos;t answer right now. Tap the phone to try again.</p>
          )}
          {state === 'live' && <p className="call__timer">{clock(seconds)}</p>}
        </div>

        <div className="call__controls">
          {state === 'failed' && (
            <span className="call__slot">
              <button
                type="button"
                className="call__btn call__btn--accept"
                onClick={() => ring()}
                aria-label="Call again"
              >
                <PhoneIcon />
              </button>
              <em>Call again</em>
            </span>
          )}

          {state === 'live' && (
            <span className="call__slot">
              <button
                type="button"
                className={`call__btn call__btn--mic${mic ? ' is-on' : ''}`}
                onClick={toggleMic}
                aria-pressed={mic}
                aria-label={mic ? 'Stop speaking' : 'Speak'}
              >
                <MicIcon off={!mic} />
              </button>
              <em>{mic ? 'Listening' : 'Speak'}</em>
            </span>
          )}

          <span className="call__slot">
            <button
              type="button"
              className="call__btn call__btn--end"
              onClick={() => (state === 'live' ? onDone(turn, seconds, said) : onBack())}
              aria-label={state === 'live' ? (over ? callCopy.endScene : 'Hang up') : 'Hang up'}
            >
              <PhoneIcon down />
            </button>
            {state === 'live' && (
              <em className="clive__end">
                {scene ? (over ? callCopy.endScene : 'End') : callCopy.endFree}
              </em>
            )}
            {state === 'failed' && <em>End</em>}
          </span>
        </div>
      </div>
    </div>
  )
}

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function PhoneIcon({ down = false }: { down?: boolean }) {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      style={down ? { transform: 'rotate(135deg)' } : undefined}
    >
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.58 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.6a1 1 0 0 1-.25 1z" />
    </svg>
  )
}

function MicIcon({ off }: { off: boolean }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3z" />
      <path d="M17.3 11a.9.9 0 0 0-1.8 0 3.5 3.5 0 0 1-7 0 .9.9 0 0 0-1.8 0 5.3 5.3 0 0 0 4.4 5.2V19h-2a.9.9 0 0 0 0 1.8h5.8a.9.9 0 0 0 0-1.8h-2v-2.8a5.3 5.3 0 0 0 4.4-5.2z" />
      {off && <path d="M4 3.6 20.4 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  )
}

/* ------------------------------------------------------------ briefing ---- */

function BackArrow() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M20 12H4m0 0 6.5-6.5M4 12l6.5 6.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** the levels, with the one the account is on in front */
const bandOrder = (band: Band): Band[] => [
  band,
  ...(['beginner', 'intermediate', 'advanced'] as Band[]).filter((b) => b !== band),
]

/**
 * What you are about to do, before the line is open.
 *
 * The scene offered on arrival is the first of the account's own level, the
 * same one every time, so "Practise again" has somewhere to return to. The
 * other five are a click away: scope lock decides what is *offered*, and this
 * is a preview — hiding four of the six would hide most of what there is to
 * judge.
 */
function Briefing({ asked, onNavigate }: { asked: string | null; onNavigate: Nav }) {
  const band = currentBand()
  const mine = scenarios.filter((s) => s.band === band)
  // the map opens a unit's review straight onto its own scene; everything
  // else arrives at the first scene of the account's level
  const [pickedId, setPickedId] = useState((asked && scenarioById(asked)?.id) ?? mine[0].id)
  const [listOpen, setListOpen] = useState(false)
  const [free, setFree] = useState(false)
  const scene = scenarioById(pickedId) ?? mine[0]
  const course = ongoingCourses.find((c) => c.progress > 0) ?? ongoingCourses[0]

  return (
    <div className="cbrief">
      <header className="cbrief__bar">
        <button
          type="button"
          className="cbrief__back"
          onClick={() => onNavigate('/ai-tutor')}
          aria-label={callCopy.back}
        >
          <BackArrow />
        </button>
        <h1>{callCopy.briefTitle}</h1>
      </header>

      {free ? (
        <FreeTalk onBack={() => setFree(false)} onNavigate={onNavigate} />
      ) : (
      <section className="cbrief__card">
        <p className="cbrief__icon" aria-hidden>
          {scene.icon}
        </p>
        <h2 className="cbrief__title">{scene.title}</h2>
        <p className="cbrief__task">{scene.task}</p>
        <p className="cbrief__where">
          {scene.unit ? `Review of “${scene.unit}”` : `${level.name} · while you are on “${course.title}”`}
        </p>

        <p className="cbrief__wordsHead">{callCopy.wordsHead}</p>
        <ul className="cbrief__words">
          {scene.words.map((word) => (
            <li key={word} className="cbrief__word">
              {word}
            </li>
          ))}
        </ul>

        <div className="cbrief__acts">
          <button
            type="button"
            className="btn cbrief__start"
            onClick={() => onNavigate(`/ai-tutor/call/live?s=${scene.id}`)}
          >
            {callCopy.start}
          </button>
          <button
            type="button"
            className="cbrief__more"
            aria-expanded={listOpen}
            onClick={() => setListOpen((open) => !open)}
          >
            {callCopy.more}
          </button>
        </div>

        {listOpen && (
          <div className="cbrief__list">
            {bandOrder(band).map((b) => (
              <div key={b} className="cbrief__group">
                <p className="cbrief__groupHead">{bandLabel[b]}</p>
                <ul>
                  {scenarios
                    .filter((s) => s.band === b)
                    .map((s) => (
                      <li key={s.id}>
                        <button
                          type="button"
                          className={`cbrief__option${s.id === scene.id ? ' is-on' : ''}`}
                          onClick={() => {
                            setPickedId(s.id)
                            setListOpen(false)
                          }}
                        >
                          <span aria-hidden>{s.icon}</span>
                          {s.title}
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        <p className="cbrief__or">
          {callCopy.freeWay}{' '}
          <button type="button" className="cbrief__free" onClick={() => setFree(true)}>
            {callCopy.freeLink}
          </button>
        </p>
      </section>
      )}
    </div>
  )
}

/**
 * The second way in: no scene, no script, just something to talk about.
 *
 * A topic is required — an empty call has nothing for Renald to answer, and
 * "say anything" is the hardest prompt there is for a child.
 */
function FreeTalk({ onBack, onNavigate }: { onBack: () => void; onNavigate: Nav }) {
  const [topic, setTopic] = useState('')
  const ready = topic.trim().length > 0

  const start = () => {
    if (!ready) return
    onNavigate(`/ai-tutor/call/live?s=free&t=${encodeURIComponent(topic.trim())}`)
  }

  return (
    <section className="cfree">
      <p className="cbrief__icon" aria-hidden>
        💬
      </p>
      <h2 className="cbrief__title">{callCopy.freeLink}</h2>
      <label className="cfree__label" htmlFor="call-topic">
        {freeTalk.label}
      </label>
      <div className="cfree__row">
        <input
          id="call-topic"
          className="cfree__input"
          value={topic}
          maxLength={80}
          placeholder={freeTalk.placeholder}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && start()}
        />
        <button
          type="button"
          className="cfree__dice"
          aria-label="Pick a topic for me"
          onClick={() =>
            setTopic(freeTalk.suggestions[Math.floor(Math.random() * freeTalk.suggestions.length)])
          }
        >
          🎲
        </button>
      </div>
      <ul className="cfree__suggestions">
        {freeTalk.suggestions.map((s) => (
          <li key={s}>
            <button type="button" className="cfree__suggestion" onClick={() => setTopic(s)}>
              {s}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn cfree__start" disabled={!ready} onClick={start}>
        {callCopy.freeStart}
      </button>
      {!ready && <p className="cfree__hint">{callCopy.freeHint}</p>}
      <button type="button" className="cfree__back" onClick={onBack}>
        {callCopy.freeBack}
      </button>
    </section>
  )
}

/* -------------------------------------------------------------- report ---- */

/** "130" seconds in the words a child reads, not 2:10 */
function spell(secs: number) {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  const mins = m === 1 ? '1 minute' : `${m} minutes`
  const secsWord = s === 1 ? '1 second' : `${s} seconds`
  if (m === 0) return secsWord
  return s === 0 ? mins : `${mins} ${secsWord}`
}

/**
 * What the call added up to.
 *
 * Everything here is either counted (turns, seconds, the lines that were
 * tapped) or written into the scene (the sounds, the next step). Nothing was
 * heard, so nothing claims to have been.
 */
function Report({
  scene,
  topic,
  turns,
  secs,
  said,
  onNavigate,
}: {
  scene: Scenario | null
  topic: string
  turns: number
  secs: number
  said: number[]
  onNavigate: Nav
}) {
  const done = scene ? turns >= scene.turns.length : false
  const usedWords = scene
    ? scene.words.filter((word) =>
        said.some((i) => scene.turns[i]?.say.toLowerCase().includes(word.toLowerCase())),
      )
    : []

  return (
    <div className="creport">
      <p className="creport__fox" aria-hidden>
        🦊
      </p>
      <h1 className="creport__head">{done ? callCopy.reportDone : callCopy.reportShort}</h1>

      <p className="creport__task">
        {scene
          ? done
            ? `✓ ${scene.done}`
            : `You stopped after ${turns} of ${scene.turns.length} turns.`
          : `You talked about ${topic}.`}
      </p>
      <p className="creport__meta">
        {spell(secs)} · {turns === 1 ? '1 turn' : `${turns} turns`}
      </p>

      {scene && (
        <section className="creport__words">
          <h2>{callCopy.wordsUsed}</h2>
          <ul>
            {scene.words.map((word) => {
              const used = usedWords.includes(word)
              return (
                <li key={word} className={`creport__word${used ? ' is-used' : ''}`}>
                  {word} {used ? '✓' : <em>— {callCopy.notUsed}</em>}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {scene && (
        <section className="creport__sounds">
          <h2>{callCopy.soundsHead}</h2>
          <ul>
            {scene.sounds.map((sound) => (
              <li key={sound} className="creport__sound">
                {sound}
              </li>
            ))}
          </ul>
          <p className="creport__note">{callCopy.soundsNote}</p>
        </section>
      )}

      <p className="creport__next">
        <strong>{callCopy.nextHead}:</strong> {scene ? scene.next : freeTalk.next}
      </p>

      <div className="creport__acts">
        <button
          type="button"
          className="btn creport__again"
          onClick={() => onNavigate('/ai-tutor/call')}
        >
          {callCopy.again}
        </button>
        <button type="button" className="creport__tutor" onClick={() => onNavigate('/ai-tutor')}>
          {callCopy.toTutor}
        </button>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- page ---- */

export function Call({
  step,
  search,
  onNavigate,
}: {
  step: CallStep
  search: string
  onNavigate: Nav
}) {
  const params = new URLSearchParams(search)
  const id = params.get('s') ?? ''
  const topic = (params.get('t') ?? '').trim()
  const free = id === 'free' && topic.length > 0
  const scene = scenarioById(id)

  if (step === 'brief') return <Briefing asked={params.get('s')} onNavigate={onNavigate} />

  // a call with neither a scene nor a topic behind it is not a call
  if (!scene && !free) return <Missing onNavigate={onNavigate} />

  if (step === 'report') {
    // a report is a record of a call that happened; without both numbers
    // there was no call to report, whatever the URL says. Number('') and
    // Number(null) are both 0, so an empty or missing one has to be caught
    // before it is read as a call that lasted no time
    const raw = (key: string) => (params.get(key) ?? '').trim()
    if (raw('turns') === '' || raw('secs') === '') return <Missing onNavigate={onNavigate} />
    const turns = Number(raw('turns'))
    const secs = Number(raw('secs'))
    if (!Number.isFinite(turns) || !Number.isFinite(secs)) {
      return <Missing onNavigate={onNavigate} />
    }
    // "said=" with nothing after it is no taps at all; Number('') is 0, which
    // would tick the first line of a call the learner never spoke in
    const said = (params.get('said') ?? '')
      .split(',')
      .filter((part) => part.trim() !== '')
      .map((n) => Number(n))
      .filter((n) => Number.isInteger(n) && n >= 0)
    return (
      <Report
        scene={scene ?? null}
        topic={topic}
        turns={Math.max(0, Math.trunc(turns))}
        secs={Math.max(0, Math.trunc(secs))}
        said={said}
        onNavigate={onNavigate}
      />
    )
  }

  return (
    <Live
      scene={scene ?? null}
      topic={topic}
      onBack={() => onNavigate('/ai-tutor/call')}
      onDone={(turns, secs, said) =>
        onNavigate(
          `/ai-tutor/call/report?s=${scene ? scene.id : 'free'}&turns=${turns}&secs=${secs}` +
            `&said=${said.join(',')}${free ? `&t=${encodeURIComponent(topic)}` : ''}`,
        )
      }
    />
  )
}

/** the lines Renald keeps for a topic, or the ones he falls back on */
function freeLines(topic: string): string[] {
  return freeTalk.replies.find((r) => r.match.test(topic))?.lines ?? freeTalk.fallback
}

/** a typed or stale URL with no scene behind it just goes back to the start */
function Missing({ onNavigate }: { onNavigate: Nav }) {
  useEffect(() => {
    onNavigate('/ai-tutor/call', { replace: true })
  }, [onNavigate])
  return null
}
