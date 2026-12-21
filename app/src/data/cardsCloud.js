// Card edits live in the cloud, with no sign-in, so they follow her to every device.
// Table ab_card_edits and bucket ab-cards in the Supabase project of her own apps.
const URL_BASE = 'https://ktqmwpbzcnzkhjskqisy.supabase.co'
const KEY = 'sb_publishable_IkreG7naPa1h-d4kGp1gpA_sLU4tg5q'
const HEADERS = { apikey: KEY, Authorization: `Bearer ${KEY}` }

export const imageUrl = (path) => `${URL_BASE}/storage/v1/object/public/ab-cards/${path}`

export async function loadCards() {
  const res = await fetch(`${URL_BASE}/rest/v1/ab_card_edits?select=card_id,edits,image_path`, { headers: HEADERS })
  if (!res.ok) throw new Error(`load ${res.status}`)
  return res.json()
}

// Only the columns given are changed; the row is created on the first edit
export async function saveCard(cardId, patch) {
  const res = await fetch(`${URL_BASE}/rest/v1/ab_card_edits?on_conflict=card_id`, {
    method: 'POST',
    headers: { ...HEADERS, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ card_id: cardId, ...patch, updated_at: new Date().toISOString() }),
  })
  if (!res.ok) throw new Error(`save ${res.status}`)
}

// Every upload gets a new name, so no device keeps showing an old cached picture
export async function uploadImage(cardId, blob) {
  const path = `${cardId}-${Date.now()}.jpg`
  const res = await fetch(`${URL_BASE}/storage/v1/object/ab-cards/${path}`, {
    method: 'POST',
    headers: { ...HEADERS, 'Content-Type': 'image/jpeg' },
    body: blob,
  })
  if (!res.ok) throw new Error(`upload ${res.status}`)
  return path
}
