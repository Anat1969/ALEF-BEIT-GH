import { Fragment, createContext, useContext, useEffect, useRef, useState } from 'react'
import RichText from './text/RichText'
import { DECK, DECK_NAME, DECK_LINE, GAMES } from '../data/cards'
import { useLetters } from '../hooks/useLetters'
import { loadCards, saveCard, uploadImage, imageUrl } from '../data/cardsCloud'

// Her own wording for every card is kept in the cloud, on top of the app's text.
// The copy on this device only makes the first paint instant.
const EDITS_KEY = 'card-edits-v1'
const readEdits = () => {
  try { return JSON.parse(localStorage.getItem(EDITS_KEY)) || {} } catch { return {} }
}

// Inside the stage in edit mode every text is a field; on the print sheet it is plain text.
const EditCtx = createContext(null)

function T({ k, className, as: Tag = 'span', rich = false }) {
  const ctx = useContext(EditCtx)
  const card = useContext(CardCtx)
  const value = card[k]
  if (!ctx?.editing) {
    return rich ? <RichText text={value} as={Tag} className={className} /> : <Tag className={className}>{value}</Tag>
  }
  return (
    <Tag
      className={`${className || ''} pedit`}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck={false}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}
      onBlur={(e) => ctx.save(card.id, k, e.currentTarget.innerText.trim())}
    >
      {value}
    </Tag>
  )
}
const CardCtx = createContext(null)

// The app's card with her edits laid over it, flattened to one level of keys
function flat(card, edits) {
  return {
    ...card,
    plusWord: card.plus.word, plusMore: card.plus.more.join(' · '), plusLine: card.plus.line,
    minusWord: card.minus.word, minusMore: card.minus.more.join(' · '), minusLine: card.minus.line,
    insight: card.insight.replace(/\*\*/g, ''),
    ...edits,
  }
}

// The number, large and faint, on the diagonal
function Ghost({ id, where }) {
  return <bdi className={`pghost pghost-${where} pghost-${String(id).length}`} aria-hidden="true">{id}</bdi>
}

// One direction of the force. The other end of the card is the same block turned
// 180 degrees, as on a playing card: the card has no "up".
function Direction({ kind }) {
  const card = useContext(CardCtx)
  return (
    <div className={`pdir pdir-${kind}`}>
      <span className="pdir-glyph" aria-hidden="true">{card.letter}</span>
      <div className="pdir-text">
        <T k={`${kind}Word`} className="pdir-word" />
        <T k={`${kind}More`} className="pdir-more" />
        <T k={`${kind}Line`} className="pdir-line" />
      </div>
    </div>
  )
}

function CardFront({ card, image }) {
  return (
    <CardCtx.Provider value={card}>
      <div className="pface pface-front">
        <div className="pdeco"><Ghost id={card.id} where="a" /><Ghost id={card.id} where="b" /></div>
        <Direction kind="plus" />
        <div className="pimage">
          <div className="pimage-cut">
            {image
              ? <img src={image} alt="" />
              : <span className="pimage-glyph" aria-hidden="true">{card.letter}</span>}
          </div>
          <T k="power" className="ppower" />
        </div>
        <Direction kind="minus" />
      </div>
    </CardCtx.Provider>
  )
}

// The distilled back: the force, the two words and what joins them, a question, one act.
function CardBackDistilled({ card }) {
  return (
    <CardCtx.Provider value={card}>
      <div className="pface pface-back pback2">
        <div className="pdeco">
          <span className="pwater" aria-hidden="true">{card.letter}</span>
          <Ghost id={card.id} where="a" />
          <Ghost id={card.id} where="b" />
        </div>
        <div className="pb2-head">
          <span className="pback-glyph" aria-hidden="true">{card.letter}</span>
          <T k="power" className="pb2-power" />
        </div>

        <div className="pb2-pair">
          <span className="plabel">שתי מילים, שורש אחד</span>
          <div className="pb2-words">
            <div className="pb2-word pb2-plus">
              <T k="plusWord" className="pb2-w" />
              <T k="plusLine" className="pb2-line" />
            </div>
            <span className="pb2-or" aria-hidden="true">או</span>
            <div className="pb2-word pb2-minus">
              <T k="minusWord" className="pb2-w" />
              <T k="minusLine" className="pb2-line" />
            </div>
          </div>
          <p className="pb2-root"><T k="root" className="hand-mark" rich /></p>
        </div>

        <div className="pask">
          <span className="plabel">שאלה</span>
          <T as="p" k="question" />
        </div>

        <div className="ptilt">
          <span className="plabel">מטים לחיוב</span>
          <T as="p" k="tilt" />
        </div>
      </div>
    </CardCtx.Provider>
  )
}

function CardBack({ card, name }) {
  if (card.root) return <CardBackDistilled card={card} />
  return (
    <CardCtx.Provider value={card}>
      <div className="pface pface-back">
        <div className="pdeco">
          <span className="pwater" aria-hidden="true">{card.letter}</span>
          <Ghost id={card.id} where="a" />
          <Ghost id={card.id} where="b" />
        </div>
        <div className="pback-head">
          <span className="pback-glyph" aria-hidden="true">{card.letter}</span>
          <div className="pback-title">
            <span className="pback-name">{name}</span>
            <span className="pback-power">{card.power}</span>
            <span className="pback-meta">{card.tier.name} · {card.tier.circle}</span>
          </div>
        </div>

        <p className="pback-insight"><T k="insight" className="hand-mark" /></p>

        <dl className="pfacts">
          <div><dt>השם</dt><T as="dd" k="nameMeaning" /></div>
          <div><dt>הצליל</dt><T as="dd" k="sound" rich /></div>
          <div><dt>הצורה</dt><T as="dd" k="shape" /></div>
          <div><dt>שתי מילים, שורש אחד</dt><dd><b className="t-plus">{card.plusWord}</b> מול <b className="t-minus">{card.minusWord}</b></dd></div>
        </dl>

        <div className="pask">
          <span className="plabel">שאלה</span>
          <T as="p" k="question" />
        </div>

        <div className="ptilt">
          <span className="plabel">מטים לחיוב</span>
          <T as="p" k="tilt" />
        </div>

        <div className="psource"><span className="plabel">מקור</span><T k="source" /></div>

        <div className="pfoot">
          <span>{card.before ? `${card.before}׳` : 'ראשית'} ← <b>{card.letter}׳</b> ← {card.after ? `${card.after}׳` : 'חותם'} · במראה {card.mirror}׳</span>
          <span>{DECK_NAME} · <bdi>{card.order}/22</bdi></span>
        </div>
      </div>
    </CardCtx.Provider>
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
          <span key={c.id} style={{ transform: `rotate(${(i * 360) / 22}deg) translateY(-31cqw) rotate(${-(i * 360) / 22}deg)` }}>{c.letter}</span>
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
      <p className="prules-lead">לקלף אין למעלה ולמטה. <span className="hand-mark">הכיוון נקבע בידיים שלך.</span></p>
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

// Line icons, one stroke weight, drawn in the current color
const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.map((p) => <path key={p} d={p} />)}
  </svg>
)
const ICONS = {
  // two faces of one card
  flip: ['M12 3v18', 'M8 6H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3', 'M16 6h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-3', 'M15 10l2 2-2 2'],
  // half a turn
  turn: ['M4 12a8 8 0 0 1 14-5.3', 'M18 3v4h-4', 'M20 12a8 8 0 0 1-14 5.3', 'M6 21v-4h4'],
  // one card leaving the deck
  // to the next card and back, in the order of the alphabet
  next: ['M14 6l-6 6 6 6'],
  prev: ['M10 6l6 6-6 6'],
  draw: ['M5 9h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z', 'M8 9V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-3', 'M10 12v5', 'M8 14l2-2 2 2'],
}

// Photos from Midjourney are large; the card needs 1400px at most
const shrink = (file) => new Promise((resolve, reject) => {
  const img = new Image()
  img.onload = () => {
    const k = Math.min(1, 1400 / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * k)
    c.height = Math.round(img.height * k)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    URL.revokeObjectURL(img.src)
    c.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no image'))), 'image/jpeg', 0.88)
  }
  img.onerror = reject
  img.src = URL.createObjectURL(file)
})

const COVER = 0

export default function Cards({ selectedLetterId, onPick, letterImages, editing, onDoneEditing }) {
  const { letters } = useLetters()
  const [cover, setCover] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const [turned, setTurned] = useState(false)
  const [drawn, setDrawn] = useState(null)
  const [printScope, setPrintScope] = useState(null)
  const [edits, setEdits] = useState(readEdits)
  const [note, setNote] = useState('')
  const [cloudImages, setCloudImages] = useState({})
  const fileRef = useRef(null)

  const base = DECK.find((c) => c.id === selectedLetterId) || DECK[0]
  const cardOf = (c) => flat(c, edits[c.id])
  const card = cardOf(base)
  const nameOf = (id) => letters.find((l) => l.id === id)?.name || ''
  const imageOf = (id) => (cloudImages[id] ? imageUrl(cloudImages[id]) : letterImages?.getImage(id) || null)

  // The cloud is the source: what was edited on any device replaces the local copy
  useEffect(() => {
    let cancelled = false
    loadCards().then((rows) => {
      if (cancelled) return
      const text = {}
      const images = {}
      for (const r of rows) {
        if (r.edits && Object.keys(r.edits).length) text[r.card_id] = r.edits
        if (r.image_path) images[r.card_id] = r.image_path
      }
      setEdits(text)
      setCloudImages(images)
      localStorage.setItem(EDITS_KEY, JSON.stringify(text))
    }).catch(() => setNote('הענן לא זמין כרגע. מוצג מה ששמור במכשיר.'))
    return () => { cancelled = true }
  }, [])

  const toCloud = (id, patch, done) => saveCard(id, patch)
    .then(() => setNote(done))
    .catch(() => setNote('השמירה בענן נכשלה. השינוי נשמר במכשיר הזה בלבד.'))

  const save = (id, key, value, cloud = true) => {
    const next = { ...edits, [id]: { ...edits[id], [key]: value } }
    setEdits(next)
    localStorage.setItem(EDITS_KEY, JSON.stringify(next))
    if (cloud) toCloud(id, { edits: next[id] }, 'נשמר בענן, לכל מכשיר.')
  }
  const resetText = () => {
    const next = { ...edits }
    delete next[card.id]
    setEdits(next)
    localStorage.setItem(EDITS_KEY, JSON.stringify(next))
    toCloud(card.id, { edits: {} }, 'הטקסטים של הקלף חזרו למקור.')
  }
  const resetImage = () => {
    setCloudImages((prev) => ({ ...prev, [card.id]: null }))
    toCloud(card.id, { image_path: null }, 'חזרה לתמונה המקורית.')
  }

  const show = (id) => {
    setFlipped(false)
    setTurned(false)
    setDrawn(null)
    setNote('')
    setCover(id === COVER)
    if (id !== COVER) onPick(id)
  }

  // One step along the deck; the rules card sits between ת and א
  const step = (d) => {
    const ring = [...DECK.map((c) => c.id), COVER]
    const at = ring.indexOf(cover ? COVER : base.id)
    show(ring[(at + d + ring.length) % ring.length])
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

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(card.prompt)
      setNote('הפרומפט הועתק.')
    } catch {
      setNote('ההעתקה לא הצליחה בדפדפן הזה. אפשר לסמן את הטקסט ולהעתיק ידנית.')
    }
  }

  const pickImage = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setNote('מעלה את התמונה...')
      const id = card.id
      const path = await uploadImage(id, await shrink(file))
      setCloudImages((prev) => ({ ...prev, [id]: path }))
      toCloud(id, { image_path: path }, 'התמונה הוחלפה, ונשמרה בענן.')
    } catch {
      setNote('התמונה לא עלתה. בודקים שזה קובץ תמונה ושיש חיבור.')
    }
  }

  // The print sheet is built only when asked; printing waits for its images
  useEffect(() => {
    if (!printScope) return
    let cancelled = false
    // A4 on its side, two A5 cards to a sheet, no margins, only while the deck is printing
    const page = document.createElement('style')
    page.textContent = '@page { size: A4 portrait; margin: 0 }'
    document.head.appendChild(page)
    document.documentElement.classList.add('printing-cards')
    const done = () => setPrintScope(null)
    window.addEventListener('afterprint', done)
    const images = [...document.querySelectorAll('.print-deck img')]
    Promise.all([
      document.fonts.ready,
      ...images.map((img) => (img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r }))),
    ]).then(() => { if (!cancelled) window.print() })
    return () => {
      cancelled = true
      window.removeEventListener('afterprint', done)
      page.remove()
      document.documentElement.classList.remove('printing-cards')
    }
  }, [printScope])

  const flip = () => setFlipped((f) => !f)

  // Arrow keys leaf through the deck. In Hebrew the next card is to the left.
  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const t = e.target
      if (t?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t?.tagName)) return
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(1) }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(-1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // The print sheet: A4 on its side holds two cards. COVER stands for the rules card.
  const printList = printScope === 'deck' ? [COVER, ...DECK] : printScope ? [cover ? COVER : base] : []
  const sheets = []
  for (let i = 0; i < printList.length; i += 4) sheets.push(printList.slice(i, i + 4))
  const printSlot = (c, side, k) => {
    if (c === undefined) return <div key={k} className="print-slot" />
    const id = c === COVER ? 'rules' : c.id
    const face = c === COVER
      ? (side === 'front' ? <CoverFront /> : <CoverBack />)
      : side === 'front'
        ? <CardFront card={cardOf(c)} image={imageOf(c.id)} />
        : <CardBack card={cardOf(c)} name={nameOf(c.id)} />
    return <div key={k} className="print-slot" data-card={id}><div className="pcard print-face">{face}</div></div>
  }
  const facingWord = turned ? card.minusWord : card.plusWord
  const stageLabel = cover
    ? `קלף הפתיחה, ${flipped ? 'צד הכללים' : 'צד השער'}. לחיצה הופכת`
    : `קלף ${card.letter}, ${flipped ? 'צד ההטיה' : `צד הכוח, פונה אלייך: ${facingWord}`}. לחיצה הופכת`
  const isEditing = editing && !cover

  return (
    <div className={`cards-page ${isEditing ? 'is-editing' : ''}`}>
      <section className="cards-stage" aria-label="הקלף">
        <div className="pcard-wrap">
          <div
            className={`pcard ${flipped ? 'is-flipped' : ''} ${turned ? 'is-turned' : ''}`}
            role={isEditing ? 'group' : 'button'}
            tabIndex={isEditing ? undefined : 0}
            aria-label={stageLabel}
            onClick={isEditing ? undefined : flip}
            onKeyDown={isEditing ? undefined : (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip() } }}
          >
            <EditCtx.Provider value={{ editing: isEditing, save }}>
              <div className="pcard-inner">
                {cover ? <CoverFront /> : <CardFront card={card} image={imageOf(card.id)} />}
                {cover ? <CoverBack /> : <CardBack card={card} name={nameOf(card.id)} />}
              </div>
            </EditCtx.Provider>
          </div>

          <div className="pcard-tools">
            <button className="ptool" aria-label="היפוך הקלף" title="היפוך הקלף" onClick={flip}><Icon d={ICONS.flip} /></button>
            {!cover && <button className="ptool" aria-label="סיבוב הכיוון" title="סיבוב הכיוון" onClick={() => { setFlipped(false); setTurned((t) => !t) }}><Icon d={ICONS.turn} /></button>}
            <button className="ptool" aria-label="שליפת קלף" title="שליפת קלף" onClick={draw}><Icon d={ICONS.draw} /></button>
            <span className="ptool-gap" aria-hidden="true" />
            <button className="ptool" aria-label="הקלף הקודם" title="הקלף הקודם" onClick={() => step(-1)}><Icon d={ICONS.prev} /></button>
            <button className="ptool" aria-label="הקלף הבא" title="הקלף הבא" onClick={() => step(1)}><Icon d={ICONS.next} /></button>
          </div>
        </div>
      </section>

      <aside className="cards-side">
        <h2 className="page-title">{DECK_NAME}</h2>
        <RichText text="אותה אות היא שורש ל**שתי מילים הפוכות**." as="p" className="insight-line" />

        <p className="cards-status" aria-live="polite">
          {cover && 'קלף הפתיחה: שער מצד אחד, שלושה משחקים מהצד השני.'}
          {!cover && drawn && (drawn.reversed
            ? <>שלפת את <b>{card.letter}׳</b>, והמילה שפונה אלייך היא <b className="t-minus">{card.minusWord}</b>. הופכים את הקלף וקוראים איך מטים.</>
            : <>שלפת את <b>{card.letter}׳</b>, והמילה שפונה אלייך היא <b className="t-plus">{card.plusWord}</b>. הכיוון של היום.</>)}
          {!cover && !drawn && <>{card.power}: פונה אלייך <b className={turned ? 't-minus' : 't-plus'}>{facingWord}</b>.</>}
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

        {isEditing ? (
          <div className="cards-edit">
            <span className="label">עריכת הקלף של {card.letter}׳</span>
            <p className="cards-hint">לוחצים על כל טקסט בקלף וכותבים. השינוי נשמר בענן ביציאה מהשדה, ומופיע בכל מכשיר.</p>
            <label className="label" htmlFor="card-prompt">פרומפט לתמונה, למידג׳רני</label>
            <textarea
              id="card-prompt"
              className="cards-prompt"
              rows={5}
              value={card.prompt}
              onChange={(e) => save(card.id, 'prompt', e.target.value, false)}
              onBlur={(e) => save(card.id, 'prompt', e.target.value)}
            />
            <div className="cards-actions">
              <button className="cta-solid" onClick={copyPrompt}>העתקת הפרומפט</button>
              <button className="cta-line" onClick={() => fileRef.current?.click()}>החלפת התמונה</button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickImage} />
            </div>
            <div className="cards-actions">
              <button className="cta-line" onClick={resetImage}>התמונה המקורית</button>
              <button className="cta-line" onClick={resetText}>הטקסט המקורי</button>
              <button className="cta-line" onClick={onDoneEditing}>סיום עריכה</button>
            </div>
            <p className="cards-hint" role="status">{note}</p>
          </div>
        ) : (
          <div className="cards-print">
            <span className="label">הדפסה על קרטון, ארבעה קלפים בדף A4</span>
            <div className="cards-actions">
              <button className="cta-line" onClick={() => setPrintScope('deck')}>כל החפיסה, 6 דפים</button>
              <button className="cta-line" onClick={() => setPrintScope('one')}>הקלף הזה</button>
            </div>
            <p className="cards-hint">בחלון ההדפסה: נייר A4 לאורך, קנה מידה 100%, דו־צדדי עם היפוך בצלע הארוכה. חותכים לאורך שני הקווים הדקים. הרקע לבן, כדי לחסוך בצבע.</p>
          </div>
        )}
      </aside>

      {printScope && (
        <div className="print-deck" aria-hidden="true">
          {sheets.map((pair, i) => (
            <Fragment key={i}>
              {/* Fronts as they are read; backs with the columns swapped, so each back lands behind its own front */}
              <div className="print-sheet" data-side="front">
                {[0, 1, 2, 3].map((n) => pair[n]).map((c, k) => printSlot(c, "front", k))}
              </div>
              <div className="print-sheet" data-side="back">
                {[1, 0, 3, 2].map((n) => pair[n]).map((c, k) => printSlot(c, "back", k))}
              </div>
            </Fragment>
          ))}
        </div>
      )}
    </div>
  )
}
