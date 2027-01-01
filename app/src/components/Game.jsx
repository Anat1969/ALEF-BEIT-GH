import { useState } from 'react'
import PageIntro from './PageIntro'
import RichText from './text/RichText'
import { DECK, GAMES } from '../data/cards'

// "סובבי את הקלף": the deck's own mechanic as a game. A card has no up.
// Each round shows a force that went the wrong way (its line, without the word
// or the letter). Recognise the letter, and the card turns: red becomes green.
const ROUNDS = 7
const BEST_KEY = 'game-turn-best'

const shuffle = (list) => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function newGame() {
  const picks = shuffle(DECK).slice(0, ROUNDS)
  return picks.map((card) => ({
    card,
    options: shuffle([card, ...shuffle(DECK.filter((c) => c.id !== card.id)).slice(0, 3)]),
  }))
}

const readBest = () => {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 }
}

export default function Game({ onOpenCard }) {
  const [rounds, setRounds] = useState(newGame)
  const [at, setAt] = useState(0)
  const [answers, setAnswers] = useState([])
  const [best, setBest] = useState(readBest)
  // An extra half turn, so both words can be read after the answer
  const [spin, setSpin] = useState(false)
  // And a flip, to the other face, as with the printed card
  const [flip, setFlip] = useState(false)

  const done = at >= ROUNDS
  const round = rounds[Math.min(at, ROUNDS - 1)]
  const chosen = answers[at]
  const score = answers.filter((a, i) => a === rounds[i].card.id).length

  const result = chosen === undefined ? '' : chosen === round.card.id ? 'is-right' : 'is-wrong'
  const turnCard = () => { if (chosen !== undefined) setSpin((v) => !v) }
  const flipCard = () => { if (chosen !== undefined) setFlip((v) => !v) }

  const answer = (id) => {
    if (chosen !== undefined) return
    const next = [...answers]
    next[at] = id
    setAnswers(next)
  }

  const nextRound = () => {
    setSpin(false)
    setFlip(false)
    const n = at + 1
    setAt(n)
    if (n >= ROUNDS && score > best) {
      setBest(score)
      try { localStorage.setItem(BEST_KEY, String(score)) } catch { /* storage blocked */ }
    }
  }

  const again = () => {
    setSpin(false)
    setFlip(false)
    setRounds(newGame())
    setAnswers([])
    setAt(0)
  }

  return (
    <div>
      <PageIntro
        title="סובבי את הקלף"
        insight="מזהים את הצל, ו**מסובבים** אותו."
        explain="בכל סיבוב כוח שיצא מכיוונו. מזהים איזו אות, והקלף מתהפך לחיוב."
        howToUse={`${ROUNDS} סיבובים. בוחרים אות מתוך ארבע. ==אותו כוח, שני כיוונים==: הקלף מסתובב, והמילה האדומה נעשית ירוקה.`}
      />

      {!done ? (
        <section className="game" aria-label={`סיבוב ${at + 1} מתוך ${ROUNDS}`}>
          <div className="game-progress">
            <span className="label">סיבוב {at + 1} מתוך {ROUNDS}</span>
            <span className="label">סובבת {score}</span>
          </div>

          <div className="game-table">
            <div className="game-card-wrap">
              <div
                className={`game-card ${chosen !== undefined ? 'is-turned' : ''} ${spin ? 'is-spun' : ''} ${flip ? 'is-flipped' : ''} ${result}`}
                aria-live="polite"
                role={chosen !== undefined ? 'button' : undefined}
                tabIndex={chosen !== undefined ? 0 : undefined}
                aria-label={chosen !== undefined ? 'היפוך הקלף' : undefined}
                onClick={flipCard}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipCard() } }}
              >
                <div className="game-flip">
                <div className="game-card-inner">
                  <div className="game-half game-half-plus">
                    {chosen !== undefined && (
                      <>
                        <span className="game-word t-plus">{round.card.plus.word}</span>
                        <span className="game-line">{round.card.plus.line}</span>
                      </>
                    )}
                  </div>
                  <span className="game-glyph">{chosen !== undefined ? round.card.letter : ''}</span>
                  <div className="game-half game-half-minus">
                    <span className="game-word t-minus">{chosen !== undefined ? round.card.minus.word : '?'}</span>
                    <span className={`game-line ${chosen === undefined ? 'game-clue' : ''}`}>{round.card.minus.line}</span>
                  </div>
                  <span className="game-light" aria-hidden="true" />
                </div>
                <div className="game-card-back" aria-hidden={!flip}>
                  <span className="game-back-glyph">{round.card.letter}</span>
                  <span className="game-back-power">{round.card.power}</span>
                  <p className="game-back-question">{round.card.question}</p>
                </div>
                </div>
              </div>
              {chosen !== undefined && (
                <div className="game-tools">
                  <button className="game-turn" onClick={turnCard} aria-label="סיבוב הקלף" title="סיבוב הקלף">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 12a8 8 0 0 1 14-5.3" /><path d="M18 3v4h-4" /><path d="M20 12a8 8 0 0 1-14 5.3" /><path d="M6 21v-4h4" />
                    </svg>
                    <span>סיבוב</span>
                  </button>
                  <button className="game-turn" onClick={flipCard} aria-label="היפוך הקלף" title="היפוך הקלף">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 3v18" /><path d="M8 7H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h3" /><path d="M16 7h3a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-3" />
                    </svg>
                    <span>היפוך</span>
                  </button>
                </div>
              )}
            </div>

            <div className="game-side">
              <p className="game-question">של איזו אות הצל הזה?</p>
              <div className="game-options">
                {round.options.map((o) => {
                  const state = chosen === undefined ? ''
                    : o.id === round.card.id ? 'is-answer'
                    : o.id === chosen ? 'is-missed' : 'is-idle'
                  return (
                    <button key={o.id} className={`game-option ${state}`} onClick={() => answer(o.id)} disabled={chosen !== undefined}>
                      <span className="game-option-glyph">{o.letter}</span>
                      <span>{o.power}</span>
                    </button>
                  )
                })}
              </div>
              {chosen !== undefined && (
                <div className={`game-reveal ${result}`}>
                  <p className="insight-line">
                    {chosen === round.card.id ? 'נכון. ' : `זו ${round.card.letter}׳, ${round.card.power}. `}
                    <span className="t-minus">{round.card.minus.word}</span> ו<span className="t-plus">{round.card.plus.word}</span>: אותו כוח.
                  </p>
                  <div className="game-tilt">
                    <span className="game-tilt-label">מסובבים כך</span>
                    <p>{round.card.tilt}</p>
                  </div>
                  <div className="cards-actions">
                    <button className="cta-solid" onClick={nextRound}>{at + 1 < ROUNDS ? 'לסיבוב הבא' : 'לסיכום'}</button>
                    <button className="cta-line" onClick={() => onOpenCard(round.card.id)}>לקלף של {round.card.letter}׳</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="game game-end" aria-label="סיכום">
          <p className="page-title">סובבת {score} מתוך {ROUNDS}</p>
          <p className="explain-line">השיא שלך: {Math.max(best, score)} מתוך {ROUNDS}.</p>
          <ul className="game-summary">
            {rounds.map((r, i) => (
              <li key={r.card.id} className={answers[i] === r.card.id ? 'is-right' : ''}>
                <span className="game-option-glyph">{r.card.letter}</span>
                <span className="t-minus">{r.card.minus.word}</span>
                <span className="pole-sep">נעשה</span>
                <span className="t-plus">{r.card.plus.word}</span>
              </li>
            ))}
          </ul>
          <div className="cards-actions">
            <button className="cta-solid" onClick={again}>משחק חדש</button>
          </div>
        </section>
      )}

      <section className="game-offline" aria-labelledby="offline-h">
        <span className="eyebrow">עם הקלפים המודפסים</span>
        <h2 id="offline-h" className="section-title">שלושה משחקים ליד השולחן</h2>
        <div className="layers">
          {GAMES.map((g) => (
            <div key={g.name} className="layer layer-do">
              <span className="layer-label">{g.name} · {g.who}</span>
              <RichText as="p" className="layer-text" text={g.how} />
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
