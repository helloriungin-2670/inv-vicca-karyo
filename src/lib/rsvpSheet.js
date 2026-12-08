// Syncs guest URL params (?to=Nama&uid=UID) and RSVP submissions with Google Apps Script.
// Paste your deployed Apps Script Web App URL into `rsvpEndpoint` in src/invitation.js.

const RSVP_STORAGE_PREFIX = 'inv-vicca-karyo:rsvp'

export function readGuestFromUrl(fallback = 'Tamu Undangan') {
  try {
    const params = new URLSearchParams(window.location.search)
    const rawName = params.get('to') || params.get('guest') || params.get('nama') || ''
    const rawUid = params.get('uid') || ''
    const cleanName = rawName.replace(/\+/g, ' ').trim()
    const cleanUid = rawUid.trim()
    return {
      name: cleanName || fallback,
      hasCustomName: Boolean(cleanName),
      uid: cleanUid,
    }
  } catch {
    return { name: fallback, hasCustomName: false, uid: '' }
  }
}

function storageKeyFor(uid) {
  return uid ? `${RSVP_STORAGE_PREFIX}:${uid}` : RSVP_STORAGE_PREFIX
}

export function readSavedRsvp(uid = '') {
  try {
    const raw = window.localStorage.getItem(storageKeyFor(uid))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && (parsed.attendance === 'hadir' || parsed.attendance === 'tidak')) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

function parsePaxFromNotes(notes) {
  const m = String(notes || '').match(/(\d+\+?)\s*(?:pax|tamu|orang)/i)
  return m ? m[1] : ''
}

export async function fetchRemoteRsvp(uid, endpointUrl) {
  if (!uid || !endpointUrl) return null
  try {
    const sep = endpointUrl.includes('?') ? '&' : '?'
    const res = await fetch(`${endpointUrl}${sep}uid=${encodeURIComponent(uid)}`)
    if (!res.ok) return null
    const data = await res.json()
    if (!data?.found) return null
    const parsedPax = data.pax ? String(data.pax) : parsePaxFromNotes(data.notes)
    const record = data.attendance
      ? {
          uid: data.uid || uid,
          name: data.name || '',
          attendance: data.attendance,
          pax: parsedPax || '',
          notes: data.notes || '',
          submittedAt: data.submittedAt || '',
        }
      : null
    if (record) {
      try {
        window.localStorage.setItem(storageKeyFor(uid), JSON.stringify(record))
      } catch {
        // Ignore storage failures.
      }
    }
    return { found: true, guestName: data.name || '', record }
  } catch {
    return null
  }
}

export async function submitRsvpRecord(record, endpointUrl) {
  try {
    window.localStorage.setItem(storageKeyFor(record.uid || ''), JSON.stringify(record))
  } catch {
    // Ignore storage failures in private browsing.
  }

  if (!endpointUrl) return { ok: true, remote: false }

  try {
    // text/plain avoids CORS preflight while Apps Script still parses e.postData.contents as JSON.
    await fetch(endpointUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(record),
    })
    return { ok: true, remote: true }
  } catch {
    return { ok: true, remote: false }
  }
}
