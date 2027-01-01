// The card deck "שני כיוונים": one card per letter, distilled from the app's own data.
// Side A (the force): image, the letter, and its two directions printed head to tail,
// so turning the card turns the direction. Side B (the turn): name, sound, shape,
// number, an insight, a question and one act that tilts the force toward good.
import POWER from './letterPower'
import KNOWLEDGE from './letterKnowledge'
import { ORDER, gematriaOf } from './systems'
import lettersData from './letters.json'

// The image brief, in Hebrew and square, ready for Midjourney
const promptOf = (id) => {
  const scene = lettersData.letters.find((l) => l.id === id)?.visual_prompt?.hebrew || ''
  return `${scene}. צילום אדריכלי דוקומנטרי, אבן גיר ואור ים־תיכוני. בלי טקסט, בלי חלוקה למסגרות. --ar 1:1`
}

const TIERS = [
  { max: 9, name: 'אחדות', circle: 'הפנים' },
  { max: 90, name: 'עשרות', circle: 'בין אדם לאדם' },
  { max: 400, name: 'מאות', circle: 'העולם' },
]

// The back of the card, distilled (Anat, 01.01.2027): only what adds knowledge,
// understanding or use. The two words and what joins them, one question, one act.
// Tried on א first, approved for all 22 letters. The act (tilt) comes from letterPower unless set here.
const BACK = {
  א: {
    root: 'אותו **אחד**: אחד שמחבר חלקים, או אחד שנבדל מכולם.',
    question: 'את מי אני צריכה מולי כדי להרגיש שאני אחת?',
    tilt: 'לפני שמתנגדים, למצוא דבר אחד שמשותף לך ולמי שמולך, ולומר אותו בקול.',
  },  ב: {
    root: 'שתיהן קורות בתוך **בית**: מה שנבנה מבפנים, או מה שנשבר מבפנים.',
    question: 'מה בבית שלך מוגן כל כך, שכבר אי אפשר להיכנס אליו?',
  },
  ג: {
    root: 'אותה **יד רצה**: אל הצורך של האחר, או אל הצורך שלי.',
    question: 'ממי קל לי לקחת, רק כי הוא לא יבקש בחזרה?',
  },
  ד: {
    root: 'שתיהן עומדות **בסף**: מי שנכנס מבין, ומי שנשאר בחוץ דואג.',
    question: 'על מה אני דואגת, כדי לא לדעת?',
  },
  ה: {
    root: 'שתיהן **פתיחות**: פתיחות שמאירה, או פתיחות שמתרוקנת.',
    question: 'למה אמרתי כן, רק כדי לא לבחור?',
  },
  ו: {
    root: 'שניהם **וו** שמחבר: מחזיק בקלות, או מושך עד שנקרע.',
    question: 'על מה אני מתווכחת, כשמה שאני רוצה באמת הוא קרבה?',
  },
  ז: {
    root: 'שניהם **חותכים** את הזמן: עצירה ששומרת, או חרב שפוגעת.',
    question: 'מה הזעם שלי מנסה לזכור?',
  },
  ח: {
    root: 'שניהם **חיים** שיוצאים החוצה: אל המטרה, או ליד המטרה.',
    question: 'במה אני מצליחה מאוד, ובכל זאת מחטיאה?',
  },
  ט: {
    root: 'שתיהן על **הכלי**: כלי שמחזיק טוב, או כלי שנסגר ומרקיב.',
    question: 'איזה טוב סגרתי בפנים עד שהחמיץ?',
  },
  י: {
    root: 'שתיהן מתחילות **בנקודה**: נקודה שצומחת, או נקודה שמוותרת.',
    question: 'על מה ויתרתי כי היה קטן מכדי להתחיל?',
  },
  כ: {
    root: 'שניהם **כף יד**: פתוחה שמחזיקה, או קמוצה שמכה.',
    question: 'מה אני מחזיקה חזק מדי, עד שהוא נמחץ?',
  },
  ל: {
    root: 'שניהם **עלייה** מעל השורה: כדי לראות רחוק, או כדי להסתכל מלמעלה.',
    question: 'ממי עוד לא הסכמתי ללמוד?',
  },
  מ: {
    root: 'שתיהן **מים**: זורמים ומנקים, או עומדים ומחמיצים.',
    question: 'איזה עלבון אני שומרת, כי הוא מצדיק אותי?',
  },
  נ: {
    root: 'שתיהן **נשימה**: אחת זוכרת לאן הולכים, השנייה רוצה רק עכשיו.',
    question: 'מה אני עושה מרעב, ומספרת לעצמי שזו נשמה?',
  },
  ס: {
    root: 'שתיהן **עיגול**: עיגול שמחזיק את מי שנופל, או עיגול שנועל את מי שבחוץ.',
    question: 'מי מחוץ למעגל שלי, בלי שאי פעם בחרתי בזה?',
  },
  ע: {
    root: 'אותה **עין**: בוחרת מה לספור, את מה שיש או את מה שחסר.',
    question: 'במי אני מקנאה, ומה זה מגלה על מה שאני רוצה?',
  },
  פ: {
    root: 'שתיהן **מילה אחת**: יוצאת מהפה, ולא חוזרת.',
    question: 'איזו מילה אני חייבת למישהו?',
  },
  צ: {
    root: 'שתיהן **צדק** שנראה: פנים אחד לחוץ ולפנים, או שני פנים.',
    question: 'איפה אני צודקת, ולא הוגנת?',
  },
  ק: {
    root: 'שתיהן **צורה**: צורה שמחזיקה תוכן, או צורה שנשארה ריקה.',
    question: 'איזה טקס בחיים שלי כבר התרוקן?',
  },
  ר: {
    root: 'שניהם **ראש** שמוביל: רואה גם את מי שמאחור, או רק את עצמו.',
    question: 'מי הולך אחריי, בלי שאני רואה אותו?',
  },
  ש: {
    root: 'שניהם **אש**: אש שמחממת ומזינה, או אש ששורפת ומסתירה.',
    question: 'מה אני מחזיקה שלם, כשהגיע זמנו להתפרק?',
  },
  ת: {
    root: 'שתיהן **סוף**: סוף שחוזר להתחלה, או סוף שלא מגיע.',
    question: 'מה אני לא מסיימת, כי סיום יחייב אותי לבחור?',
  },

}

const words = (text) => text.split(',').map((w) => w.trim()).filter(Boolean)

export const DECK = ORDER.map((ch, i) => {
  const p = POWER[ch]
  const k = KNOWLEDGE[ch]
  const id = gematriaOf(ch)
  const tier = TIERS.find((t) => id <= t.max)
  return {
    id,
    letter: ch,
    order: i + 1,
    tier,
    power: p.power,
    powerLine: p.powerLine,
    plus: { word: p.plus.word, more: words(p.plus.more), line: p.plus.line },
    minus: { word: p.minus.word, more: words(p.minus.more), line: p.minus.line },
    nameMeaning: k.nameMeaning,
    sound: k.sound,
    shape: k.shape,
    insight: k.insight,
    // Every post ends with one question to the reader
    question: p.post.split('\n').pop(),
    tilt: p.tilt,
    source: p.talmud,
    before: ORDER[i - 1] || null,
    after: ORDER[i + 1] || null,
    mirror: ORDER[21 - i],
    prompt: promptOf(id),
    ...BACK[ch],
  }
})

export const DECK_NAME = 'שני כיוונים'
export const DECK_LINE = 'לכל אות כוח, ולכל כוח שני כיוונים.'

// Three ways to play. The mechanic in all of them: the card has no "up".
export const GAMES = [
  {
    name: 'קלף היום',
    who: 'לבד · 2 דקות',
    how: 'שולפים קלף בלי להסתכל. **המילה שפונה אלייך** היא הכיוון של היום. יצאה הקשה? הופכים וקוראים איך מטים.',
  },
  {
    name: 'מראה',
    who: 'בזוג · 10 דקות',
    how: 'מניחים קלף אחד ביניכם. **כל אחד קורא מילה אחרת** באותו קלף. כל אחד מספר רגע שבו הכוח פעל אצלו בכיוון שהוא רואה, ואז מסובבים.',
  },
  {
    name: 'סובבי את הקלף',
    who: '2 ומעלה · 10 דקות',
    how: 'קוראים בקול **רק את השורה האדומה**, בלי המילה. מי שמזהה את האות מסובב את הקלף, ואומר צעד אחד שיעשה היום.',
  },
  {
    name: 'מסע של שלושה',
    who: 'קבוצה · 20 דקות',
    how: 'כל אחד שולף שלושה קלפים ומסדר לפי המספר: **מאיפה באתי, איפה אני, לאן**. הקבוצה מציעה לכל קלף צעד אחד שמטה אותו לחיוב.',
  },
]
