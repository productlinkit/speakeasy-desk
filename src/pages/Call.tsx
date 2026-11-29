// The call with Renald: a briefing, the call itself, and the report after it.
//
// Nothing here is live. The mic button is a turn-taking control, not a
// microphone: the browser is never asked for permission and nothing is
// recorded. Renald's lines come from `data/call.ts`.
import { useEffect, useRef, useState } from 'react'
import { renald } from '../data/tutor'
import './Call.css'

export type CallStep = 'brief' | 'live' | 'report'

type Nav = (to: string) => void

type CallState = 'calling' | 'live' | 'failed'
type Mood = 'idle' | 'listening' | 'talking'

const clips: Record<Mood, string> = {
  idle: '/assets/tutor/idle.mp4',
  listening: '/assets/tutor/listening.mp4',
  talking: '/assets/tutor/talking.mp4',
}

function Live({ onBack }: { onBack: () => void }) {
  const [state, setState] = useState<CallState>('calling')
  const [mood, setMood] = useState<Mood>('idle')
  const [mic, setMic] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const connect = useRef<number | undefined>(undefined)
  const reply = useRef<number | undefined>(undefined)

  const ring = () => {
    setState('calling')
    setSeconds(0)
    setMic(false)
    setMood('idle')
    window.clearTimeout(connect.current)
    connect.current = window.setTimeout(() => setState('live'), 3200)
  }

  useEffect(() => {
    ring()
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

  // the mic drives what Renald does: listening while you speak, then a reply
  const toggleMic = () => {
    window.clearTimeout(reply.current)
    if (mic) {
      setMic(false)
      setMood('talking')
      reply.current = window.setTimeout(() => setMood('idle'), 6000)
    } else {
      setMic(true)
      setMood('listening')
    }
  }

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

      <div className="call__hud">
        <div className="call__meta">
          <p className="call__name">{renald.name}</p>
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
              <button type="button" className="call__btn call__btn--accept" onClick={ring} aria-label="Call again">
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
            <button type="button" className="call__btn call__btn--end" onClick={onBack} aria-label="Hang up">
              <PhoneIcon down />
            </button>
            {state !== 'calling' && <em>End</em>}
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

/* ---------------------------------------------------------------- page ---- */

export function Call({ step, onNavigate }: { step: CallStep; search: string; onNavigate: Nav }) {
  // the briefing and the report arrive in the tasks after this one
  void step
  return <Live onBack={() => onNavigate('/ai-tutor')} />
}
