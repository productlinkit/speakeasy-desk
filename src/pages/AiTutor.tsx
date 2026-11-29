import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  fallbackReply,
  greeting,
  renald,
  replies,
  type ChatMessage,
} from '../data/tutor'
import './VideoCourses.css'
import './AiTutor.css'

export type TutorStep = 'hub' | 'chat'

/* ----------------------------------------------------------------- hub ---- */

function Hub({ onNavigate }: { onNavigate: (to: string) => void }) {
  return (
    <div className="tutor">
      <header className="vcourses__head">
        <button type="button" className="vcourses__back" onClick={() => onNavigate('/')} aria-label="Back">
          <BackArrow />
        </button>
        <h1>AI Tutor</h1>
      </header>

      <section className="hero">
        <p className="hero__title">Ask Anything, Learn Without the Confusion</p>
        {/* inert in the app too — it is a badge, not a button */}
        <span className="hero__badge">BOOST</span>
        <img src={renald.avatar} alt="" className="hero__avatar" />
      </section>

      <p className="tutor__name">{renald.name}</p>
      <span className="tutor__status">
        <i aria-hidden /> {renald.status}
      </span>

      <h2 className="vcourses__subtitle">Conversation</h2>

      <div className="tutor-cards">
        <article className="tcard tcard--chat">
          <div className="tcard__body">
            <h3>Boost Your Skills Through Fun Conversations</h3>
            <button type="button" className="btn" onClick={() => onNavigate('/ai-tutor/chat')}>
              Chat with Renald
            </button>
          </div>
          <img src="/assets/tutor/chat-fox.png" alt="" className="tcard__art" />
        </article>

        <article className="tcard tcard--call">
          <div className="tcard__body">
            <h3>1-on-1 Video Session with AI Tutor</h3>
            <button type="button" className="btn" onClick={() => onNavigate('/ai-tutor/call')}>
              Video Call
            </button>
          </div>
          <img src="/assets/tutor/call-fox.png" alt="" className="tcard__art" />
        </article>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- chat ---- */

function pickReply(text: string) {
  return replies.find((r) => r.match.test(text))?.text ?? fallbackReply
}

function Chat({ onBack }: { onBack: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, from: 'renald', text: greeting },
  ])
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState(false)
  const nextId = useRef(2)
  const timer = useRef<number | undefined>(undefined)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, typing])

  const send = (e: FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text || typing) return

    const mine: ChatMessage = { id: nextId.current++, from: 'me', text, today: true }
    setMessages((list) => [...list, mine])
    setDraft('')
    setTyping(true)

    timer.current = window.setTimeout(() => {
      setMessages((list) => [
        ...list,
        { id: nextId.current++, from: 'renald', text: pickReply(text), today: true },
      ])
      setTyping(false)
    }, 1400)
  }

  const firstToday = messages.find((m) => m.today)?.id

  return (
    <div className="chat">
      <header className="chat__head">
        <button type="button" className="chat__back" onClick={onBack} aria-label="Back">
          <BackArrow />
        </button>
        <img src={renald.avatar} alt="" className="chat__avatar" />
        <div>
          <p className="chat__name">{renald.name}</p>
          <span className="tutor__status tutor__status--sm">
            <i aria-hidden /> {renald.status}
          </span>
        </div>
      </header>

      <div className="chat__scroll" ref={scroller}>
        {messages.map((m) => (
          <div key={m.id}>
            {m.id === firstToday && (
              <p className="chat__day">
                <span>Today</span>
              </p>
            )}
            <div className={`bubble bubble--${m.from}`}>
              {m.from === 'renald' ? <Markdown text={m.text} /> : m.text}
            </div>
          </div>
        ))}
        {typing && (
          <div className="bubble bubble--renald bubble--typing" aria-label="Renald is typing">
            <i /> <i /> <i />
          </div>
        )}
      </div>

      <form className="chat__bar" onSubmit={send}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={typing ? 'Renald is typing...' : 'Type a Message...'}
          aria-label="Message"
          disabled={typing}
        />
        <button type="submit" className="chat__send" disabled={typing || !draft.trim()} aria-label="Send">
          <SendIcon />
        </button>
      </form>
    </div>
  )
}

/* ---------------------------------------------------------------- page ---- */

export function AiTutor({
  step,
  onNavigate,
}: {
  step: TutorStep
  onNavigate: (to: string) => void
}) {
  if (step === 'chat') return <Chat onBack={() => onNavigate('/ai-tutor')} />
  return <Hub onNavigate={onNavigate} />
}

/* ------------------------------------------------------------ markdown ---- */

/** just enough markdown for Renald's replies: headings, bullets, quotes, bold */
function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  const lines = text.split('\n')
  let bullets: string[] = []
  let paragraph: string[] = []
  let quote: string[] = []

  const flushBullets = () => {
    if (!bullets.length) return
    blocks.push(
      <ul key={`u${blocks.length}`}>
        {bullets.map((b, i) => (
          <li key={i}>
            <Inline text={b} />
          </li>
        ))}
      </ul>,
    )
    bullets = []
  }
  const flushParagraph = () => {
    if (!paragraph.length) return
    blocks.push(
      <p key={`p${blocks.length}`}>
        <Inline text={paragraph.join(' ')} />
      </p>,
    )
    paragraph = []
  }
  const flushQuote = () => {
    if (!quote.length) return
    blocks.push(
      <blockquote key={`q${blocks.length}`}>
        {quote.map((q, i) => (
          <span key={i}>
            <Inline text={q} />
          </span>
        ))}
      </blockquote>,
    )
    quote = []
  }
  const flush = () => {
    flushBullets()
    flushParagraph()
    flushQuote()
  }

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) {
      flush()
    } else if (line === '---') {
      flush()
      blocks.push(<hr key={`h${blocks.length}`} />)
    } else if (line.startsWith('### ')) {
      flush()
      blocks.push(
        <h4 key={`t${blocks.length}`}>
          <Inline text={line.slice(4)} />
        </h4>,
      )
    } else if (line.startsWith('> ')) {
      flushParagraph()
      flushBullets()
      quote.push(line.slice(2))
    } else if (/^[-*]\s/.test(line)) {
      flushParagraph()
      flushQuote()
      bullets.push(line.replace(/^[-*]\s/, ''))
    } else if (/^\d+\.\s/.test(line)) {
      flushParagraph()
      flushQuote()
      bullets.push(line.replace(/^\d+\.\s/, ''))
    } else {
      flushBullets()
      flushQuote()
      paragraph.push(line)
    }
  }
  flush()

  return <>{blocks}</>
}

/** `**bold**` and `*italic*` only — everything else stays plain text */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
        if (part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>
        return <span key={i}>{part}</span>
      })}
    </>
  )
}

/* --------------------------------------------------------------- bits ---- */

function BackArrow() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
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

function SendIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M3.4 20.4 21 12 3.4 3.6 3.39 10.1 15.5 12 3.39 13.9z" />
    </svg>
  )
}

