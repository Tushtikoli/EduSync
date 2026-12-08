export const EVENTS = [
  { id: 1, icon: '\u{1F4BB}', cat: 'Tech', color: '#9b8ec4', title: 'Campus Hackathon', date: '13 Dec 2026', time: '9:00 AM', place: 'Main Auditorium', going: 48 },
  { id: 2, icon: '\u{1F3A4}', cat: 'Lecture', color: '#ff8c69', title: 'Guest Lecture: AI in Industry', date: '15 Dec 2026', time: '11:00 AM', place: 'Seminar Hall', going: 32 },
  { id: 3, icon: '\u{1F3C6}', cat: 'Sports', color: '#4cc9a0', title: 'Annual Sports Meet', date: '20 Dec 2026', time: '8:00 AM', place: 'College Ground', going: 76 },
  { id: 4, icon: '\u{1FA78}', cat: 'Social', color: '#ff6b6b', title: 'Blood Donation Drive', date: '22 Dec 2026', time: '10:00 AM', place: 'Health Centre', going: 19 },
]

const KEY = 'edusync_rsvp'

export const getRsvps = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
}
export const saveRsvps = (list) => {
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* ignore */ }
}
