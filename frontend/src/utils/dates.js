// Backend send naive UTC time (no Z). Add Z so browser show local (IST) time.
export const parseUtc = (s) => {
  if (!s) return null
  const hasTz = /Z$|[+-]\d{2}:?\d{2}$/.test(s)
  return new Date(hasTz ? s : s + 'Z')
}
export const fmtWhen = (s) => {
  const d = parseUtc(s)
  return d ? d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : ''
}
export const fmtDay = (s) => {
  const d = parseUtc(s)
  return d ? d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}
export const errText = (err) => {
  const d = err?.response?.data?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d) && d[0]?.msg) return d[0].msg
  return err?.response?.status ? 'Code ' + err.response.status : 'Backend not answering.'
}
