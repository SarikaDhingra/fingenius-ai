const SYMBOLS = { INR: '\u20b9', USD: '$', EUR: '\u20ac', GBP: '\u00a3', JPY: '\u00a5' }

export function formatCurrency(amount, currency = 'INR') {
  const symbol = SYMBOLS[currency] || currency + ' '
  const value = Number(amount) || 0
  if (currency === 'INR') {
    return symbol + indianGrouping(value)
  }
  return symbol + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function indianGrouping(amount) {
  const negative = amount < 0
  amount = Math.abs(amount)
  const whole = Math.floor(amount)
  const frac = Math.round((amount - whole) * 100)
  let s = String(whole)
  let result
  if (s.length <= 3) {
    result = s
  } else {
    const last3 = s.slice(-3)
    let rest = s.slice(0, -3)
    const parts = []
    while (rest.length > 2) {
      parts.unshift(rest.slice(-2))
      rest = rest.slice(0, -2)
    }
    if (rest) parts.unshift(rest)
    result = parts.join(',') + ',' + last3
  }
  const withFrac = `${result}.${String(frac).padStart(2, '0')}`
  return negative ? `-${withFrac}` : withFrac
}

export function formatCompact(amount) {
  const value = Number(amount) || 0
  if (Math.abs(value) >= 10000000) return (value / 10000000).toFixed(1) + 'Cr'
  if (Math.abs(value) >= 100000) return (value / 100000).toFixed(1) + 'L'
  if (Math.abs(value) >= 1000) return (value / 1000).toFixed(1) + 'k'
  return value.toFixed(0)
}

export const CATEGORY_COLORS = {
  Food: '#B98A3E',
  Rent: '#3F6E5E',
  Travel: '#4C8873',
  Shopping: '#C1583F',
  Healthcare: '#8A5FA8',
  Entertainment: '#2D6E8E',
  Bills: '#7C8D87',
  Education: '#6B8E4E',
  Income: '#3F6E5E',
  Other: '#9AA8A2',
}
