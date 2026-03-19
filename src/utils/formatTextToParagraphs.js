// Turn raw text into an array of paragraphs. If paragraphs are extremely long
// and contain no line breaks, optionally insert soft breaks every ~autoBreakAt chars.
export default function formatTextToParagraphs(text, { autoBreakAt = 0 } = {}) {
  if (text == null) return []
  let s = String(text)
  // normalize newlines
  s = s.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim()
  if (!s) return []

  // split on two or more newlines as paragraph separators
  let parts = s.split(/\n{2,}/).map(p => p.trim()).filter(Boolean)

  if (autoBreakAt > 0) {
    const res = []
    for (const p of parts) {
      if (p.length <= autoBreakAt || p.includes('\n')) {
        res.push(p)
        continue
      }
      // break p into chunks without breaking words
      const words = p.split(' ')
      let cur = ''
      for (const w of words) {
        if ((cur + ' ' + w).trim().length > autoBreakAt) {
          if (cur) res.push(cur.trim())
          cur = w
        } else {
          cur = (cur + ' ' + w).trim()
        }
      }
      if (cur) res.push(cur.trim())
    }
    parts = res
  }

  return parts
}
