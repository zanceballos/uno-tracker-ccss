const toDate = (v) => (v?.toDate ? v.toDate() : v ? new Date(v) : null)
const pad2 = (n) => String(n).padStart(2, '0')

export const fmtDate = (v) => toDate(v)?.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) ?? 'To be announced'

export function toLocalInputValue(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export function defaultSessionDateTime() {
  const d = new Date()
  d.setSeconds(0, 0)
  const mins = d.getMinutes()
  const rem = 30 - (mins % 30)
  d.setMinutes(mins + (rem === 0 ? 30 : rem))
  return toLocalInputValue(d)
}
