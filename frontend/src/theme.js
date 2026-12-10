export const C = {
  ink: '#1B1340',
  cream: '#FFF9EE',
  violet: '#6C4DFF',
  lime: '#C6F432',
  sun: '#FFC83D',
  coral: '#FF6B6B',
  aqua: '#27D3C3',
}

export const SOFT = {
  sun: '#FFE08A',
  coral: '#FFC2BC',
  aqua: '#A8F0E8',
  lime: '#E4FA9C',
  violet: '#D4CCFF',
}

export const sticker = (shadow = 5) => ({
  border: '2.5px solid ' + C.ink,
  boxShadow: shadow + 'px ' + shadow + 'px 0 ' + C.ink,
})