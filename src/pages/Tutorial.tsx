import { useState } from 'react'
import { tutorialCopy, tutorialFor } from '../data/tutorial'
import './Tutorial.css'

type Nav = (to: string, options?: { replace?: boolean }) => void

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

/**
 * The first stop of every unit: what the unit is about, the words it uses,
 * and one line the learner will be able to say by the end.
 *
 * Three cards, because a child reading four is a child not practising. The
 * last card's button is the first round, so the tutorial hands straight over
 * rather than sending anyone back to the map to find it.
 */
export function Tutorial({ search, onNavigate }: { search: string; onNavigate: Nav }) {
  const unitId = new URLSearchParams(search).get('u')
  const tutorial = tutorialFor(unitId)
  const [at, setAt] = useState(0)
  const step = tutorial.steps[at]
  const last = at === tutorial.steps.length - 1

  const next = () => (last ? onNavigate('/lesson-quiz') : setAt((n) => n + 1))

  return (
    <div className="tut">
      <header className="tut__bar">
        <button
          type="button"
          className="tut__leave"
          onClick={() => onNavigate('/path')}
          aria-label="Back to the map"
        >
          <BackArrow />
        </button>
        <p className="tut__unit">
          <span className="tut__kicker">{tutorialCopy.kicker}</span>
          {tutorial.unitTitle}
        </p>
      </header>

      <section className="tut__card">
        <p className="tut__step">{tutorialCopy.step(at + 1, tutorial.steps.length)}</p>
        <div className="tut__track" aria-hidden>
          <div
            className="tut__fill"
            style={{ width: `${((at + 1) / tutorial.steps.length) * 100}%` }}
          />
        </div>

        <h1 className="tut__title">{step.title}</h1>
        <p className="tut__body">{step.body}</p>

        {step.words && (
          <>
            <p className="tut__head">{tutorialCopy.wordsHead}</p>
            <ul className="tut__words">
              {step.words.map((word) => (
                <li key={word} className="tut__word">
                  {word}
                </li>
              ))}
            </ul>
          </>
        )}

        {step.say && (
          <>
            <p className="tut__head">{tutorialCopy.sayHead}</p>
            <p className="tut__say">“{step.say}”</p>
          </>
        )}

        <div className="tut__acts">
          {at > 0 && (
            <button type="button" className="tut__back" onClick={() => setAt((n) => n - 1)}>
              {tutorialCopy.back}
            </button>
          )}
          <button type="button" className="btn tut__next" onClick={next}>
            {step.cta}
          </button>
        </div>
      </section>
    </div>
  )
}
