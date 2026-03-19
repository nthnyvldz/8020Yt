// Parse ISO 8601 duration (e.g. PT26M36S) or plain seconds and return a human-friendly string.
export default function formatDuration(input) {
  if (!input && input !== 0) return ''

  // If number-like, treat as seconds
  if (typeof input === 'number' || (!isNaN(input) && String(input).trim() !== '')) {
    const secs = Number(input)
    if (Number.isNaN(secs)) return String(input)
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = secs % 60
    if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
    return `${m}:${String(s).padStart(2,'0')}`
  }

  // Handle ISO 8601 durations starting with 'P' or 'PT'
  const iso = String(input).trim()
  if (iso.toUpperCase().startsWith('P')) {
    // regex to extract hours, minutes, seconds
    const m = iso.match(/T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/i)
    if (m) {
      const h = parseInt(m[1] || '0', 10)
      const mm = parseInt(m[2] || '0', 10)
      const s = parseInt(m[3] || '0', 10)
      if (h > 0) return `${h}:${String(mm).padStart(2,'0')}:${String(s).padStart(2,'0')}`
      return `${mm}:${String(s).padStart(2,'0')}`
    }
  }

  // Fallback: return original string
  return iso
}
