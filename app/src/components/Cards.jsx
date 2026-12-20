import { useEffect, useState } from 'react'
import RichText from './text/RichText'
import { DECK, DECK_NAME, DECK_LINE, GAMES } from '../data/cards'
import { useLetters } from '../hooks/useLetters'

// One direction of the force, printed at one end of the card. The other end is the
// same block turned 180 degrees, as on a playing card: the card has no "up".
function Direction({ card, kind }) {
  const d = card[kind]
  return (
    <div className={`pdir pdir-${kind}`}>
      <div className="pdir-index" aria-hidden="true">
        <span className="pdir-glyph">{card.letter}</span>
        <bdi className="pdir-num">{card.id}</bdi>
      </div>
      <div className="pdir-text">
        <span className="pdir-word">{d.word}</span>
        <span className="pdir-more">{d.more.join(' · ')}</span>
        <span className="pdir-line">{d.line}</span>
      </div>
    </div>
  )
}

function CardFront({ card, image, eager }) {
  return (
    <div className="pface pface-front">
      <Direction card={card} kind="plus" />
      <div className="pimage">
        {image
          ? <img src={image} alt="" loading={eager ? 'eager' : 'lazy'} />
          : <span className="pimage-glyph" aria-hidden="true">{card.letter}</span>}
        <span className="ppower">{card.power}</span>
      </div>
      <Direction card={card} kind="minus" />
    </div>
  )
}

function CardBack({ card, name }) {
  return (
    <div className="pface pface-back">
      <div className="pback-head">
        <span className="pback-glyph" aria-hidden="true">{card.letter}</span>
        <div className="pback-title">
          <span className="pback-name">{name}</span>
          <span className="pback-power">{card.power}</span>
          <span className="pback-meta"><bdi>{card.id}</bdi> · {card.tier.name} · {card.tier.circle}</span>
        </div>
      </div>

      <RichText text={`==${card.insight.replace(/\*\*/g, '')}==`} as="p" className="pback-insight" />

      <dl className="pfacts">
        <div><dt>השם</dt><dd>{card.nameMeaning}</dd></div>
        <div><dt>הצליל</dt><dd><RichText text={card.sound} /></dd></div>
        <div><dt>הצורה</dt><dd>{card.shape}</dd></div>
        <div><dt>שתי מילים, שורש אחד</dt><dd><b className="t-plus">{card.plus.word}</b> מול <b className="t-minus">{card.minus.word}</b></dd></div>
      </dl>

      <div className="pask">
        <span className="plabel">שאלה</span>
        <p>{card.question}</p>
      </div>

      <div className="ptilt">
        <span className="plabel">מטים לחיוב</span>
        <p>{card.tilt}</p>
      </div>

      <p className="psource"><span className="plabel">מקור</span>{card.source}</p>

      <div className="pfoot">
        <span>{card.before ? `${card.before}׳` : 'ראשית'} ← <b>{card.letter}׳</b> ← {card.after ? `${card.after}׳` : 'חותם'} · במראה {card.mirror}׳</span>
        <span>{DECK_NAME} · <bdi>{card.order}/22</bdi></span>
      </div>
    </div>
  )
}

// The 23rd card: the cover and the rules
function CoverFront() {
  return (
    <div className="pface pface-front pcover">
      <div className="pcover-half">
        <span className="pcover-title">{DECK_NAME}</span>
        <span className="pcover-line">{DECK_LINE}</span>
      </div>
      <div className="pcover-ring" aria-hidden="true">
        {DECK.map((c, i) => (
          <span key={c.id} style={{ transform: `rotate(${(i * 360) / 22}deg) translateY(-31cqw)` }}>{c.letter}</span>
        ))}
        <b>22</b>
      </div>
      <div className="pcover-half pcover-turned">
        <span className="pcover-title">{DECK_NAME}</span>
        <span className="pcover-line">{DECK_LINE}</span>
      </div>
    </div>
  )
}

function CoverBack() {
  return (
    <div className="pface pface-back prules">
      <span className="plabel">איך משחקים</span>
      <p className="prules-lead">לקלף אין למעלה ולמטה. <mark className="rt-insight">הכיוון נקבע בידיים שלך.</mark></p>
      <p className="prules-how">בצד הכוח שתי מילים שמתחילות באותה אות: אחת בירוק, ואחת באדום ובמהופך. מסובבים את הקלף, והכיוון מתהפך. בצד השני: השם, הצליל, הצורה, שאלה אחת, ומעשה אחד שמטה את הכוח לחיוב.</p>
      {GAMES.map((g, i) => (
        <div key={g.name} className="pgame">
          <span className="pgame-n">{i + 1}</span>
          <div>
            <span className="pgame-name">{g.name} <small>{g.who}</small></span>
            <RichText text={g.how} as="p" />
          </div>
        </div>
      ))}
      <div className="pfoot">
        <span>ירוק לחיוב · אדום לשלילה · צהוב תובנה</span>
        <span>22 אותיות</span>
      </div>
    </div>
  )
}

const COVER = 0

export default function Cards({ selectedLetterId, onPick, letterImages }) {
  const { letters } = useLetters()
  const [cover, setCover] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const [turned, setTurned] = useState(false)
  const [drawn, setDrawn] = useState(null)
  const [printScope, setPrintScope] = useState(null)

  const card = DECK.find((c) => c.id === selectedLetterId) || DECK[0]
  const nameOf = (id) => letters.find((l) => l.id === id)?.name || ''
  const imageOf = (id) => letterImages?.getImage(id) || null

  const show = (id) => {
    setFlipped(false)
    setTurned(false)
    setDrawn(null)
    setCover(id === COVER)
    if (id !== COVER) onPick(id)
  }

  // Drawing a card: a random letter, landing in a random direction
  const draw = () => {
    const next = DECK[Math.floor(Math.random() * DECK.length)]
    const reversed = Math.random() < 0.5
    onPick(next.id)
    setCover(false)
    setFlipped(false)
    setTurned(reversed)
    setDrawn({ id: next.id, reversed })
  }

  // The print sheet is built only when asked; printing waits for its images
  useEffect(() => {
    if (!printScope) return
    let cancelled = false
    // A5 with no margins, only while the deck is printing
    const page = document.createElement('style')
    page.textContent = '@page { size: A5 portrait; margin: 0 }'
    document.head.appendChild(page)
    document.documentElement.classList.add('printing-cards')
    const done = () => setPrintScope(null)
    window.addEventListener('afterprint', done)
    const images = [...document.querySelectorAll('.print-deck img')]
    Promise.all(images.map((img) => (img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r }))))
      .then(() => { if (!cancelled) window.print() })
    return () => {
      cancelled = true
      window.removeEventListener('afterprint', done)
      page.remove()
      document.documentElement.classList.remove('printing-cards')
    }
  }, [printScope])

  const facing = turned ? card.minus : card.plus
  const stageLabel = cover
    ? `קלף הפתיחה, ${flipped ? 'צד הכללים' : 'צד השער'}. לחיצה הופכת`
    : `קלף ${card.letter}, ${flipped ? 'צד ההטיה' : `צד הכוח, פונה אלייך: ${facing.word}`}. לחיצה הופכת`

  return (
    <div className="cards-page">
      <section className="cards-stage" aria-label="הקלף">
        <div
          className={`pcard ${flipped ? 'is-flipped' : ''} ${turned ? 'is-turned' : ''}`}
          role="button"
          tabIndex={0}
          aria-label={stageLabel}
          onClick={() => setFlipped((f) => !f)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFlipped((f) => !f) } }}
        >
          <div className="pcard-inner">
            {cover ? <CoverFront /> : <CardFront card={card} image={imageOf(card.id)} eager />}
            {cover ? <CoverBack /> : <CardBack card={card} name={nameOf(card.id)} />}
          </div>
        </div>
      </section>

      <aside className="cards-side">
        <h2 className="page-title">{DECK_NAME}</h2>
        <RichText text="אותה אות היא שורש ל**שתי מילים הפוכות**." as="p" className="insight-line" />
        <p className="explain-line">חפיסה של 22 קלפים ועוד קלף כללים. לכל קלף שני צדדים, ולכל כוח שני כיוונים.</p>

        <div className="cards-actions">
          <button className="cta-solid" onClick={() => setFlipped((f) => !f)}>{flipped ? 'אל צד הכוח' : 'היפוך הקלף'}</button>
          {!cover && <button className="cta-line" onClick={() => { setFlipped(false); setTurned((t) => !t) }}>סיבוב הכיוון</button>}
          <button className="cta-line" onClick={draw}>שליפת קלף</button>
        </div>

        <p className="cards-status" aria-live="polite">
          {cover && 'קלף הפתיחה: שער מצד אחד, שלושה משחקים מהצד השני.'}
          {!cover && drawn && (drawn.reversed
            ? <>שלפת את <b>{card.letter}׳</b>, והמילה שפונה אלייך היא <b className="t-minus">{card.minus.word}</b>. הופכים את הקלף וקוראים איך מטים.</>
            : <>שלפת את <b>{card.letter}׳</b>, והמילה שפונה אלייך היא <b className="t-plus">{card.plus.word}</b>. הכיוון של היום.</>)}
          {!cover && !drawn && <>{card.power}: פונה אלייך <b className={turned ? 't-minus' : 't-plus'}>{facing.word}</b>.</>}
        </p>

        <div className="cards-picker" role="tablist" aria-label="בחירת קלף">
          {DECK.map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={!cover && c.id === card.id}
              className={`poet-letter ${!cover && c.id === card.id ? 'is-active' : ''}`}
              onClick={() => show(c.id)}
            >
              {c.letter}
            </button>
          ))}
          <button
            role="tab"
            aria-selected={cover}
            className={`poet-letter cards-cover-btn ${cover ? 'is-active' : ''}`}
            onClick={() => show(COVER)}
          >
            כללים
          </button>
        </div>

        <div className="cards-print">
          <span className="label">הדפסה על קרטון, A5</span>
          <div className="cards-actions">
            <button className="cta-line" onClick={() => setPrintScope('deck')}>כל החפיסה, 46 עמודים</button>
            <button className="cta-line" onClick={() => setPrintScope('one')}>הקלף הזה</button>
          </div>
          <p className="cards-hint">בחלון ההדפסה: גודל נייר A5, בלי שוליים, דו־צדדי בהיפוך על הצד הארוך, ו"גרפיקת רקע" מסומנת. "שמירה כ־PDF" נותנת קובץ לבית דפוס.</p>
        </div>
      </aside>

      {printScope && (
        <div className="print-deck" aria-hidden="true">
          {(printScope === 'deck' || cover) && (
            <>
              <div className="pcard print-face"><CoverFront /></div>
              <div className="pcard print-face"><CoverBack /></div>
            </>
          )}
          {(printScope === 'deck' ? DECK : cover ? [] : [card]).map((c) => (
            <div key={c.id} className="print-pair">
              <div className="pcard print-face"><CardFront card={c} image={imageOf(c.id)} eager /></div>
              <div className="pcard print-face"><CardBack card={c} name={nameOf(c.id)} /></div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
