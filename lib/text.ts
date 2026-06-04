// Strip Markdown + em/en dashes + obvious "AI" tells so generated copy reads like
// a person wrote it. Used on every AI string before it reaches the UI / DB.
export function cleanProse(s: string | null | undefined): string {
  if (!s) return ''
  return (
    s
      .replace(/\r/g, '')
      // markdown headings, bold/italic markers, code ticks, leading bullets
      .replace(/^#{1,6}\s*/gm, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`+/g, '')
      .replace(/^\s*[-*•]\s+/gm, '')
      // numeric ranges joined by a dash → "to" (e.g. "24–48h" → "24 to 48h")
      .replace(/(\d)\s*[—–]\s*(\d)/g, '$1 to $2')
      // any remaining em/en dash → comma (no "AI dash")
      .replace(/\s*[—–]\s*/g, ', ')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  )
}
