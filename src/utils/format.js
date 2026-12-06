export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function formatTimeBR(iso) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(iso))
}

export function formatDateBR(isoOrDay) {
  if (!isoOrDay) return '—'
  const day = isoOrDay.slice(0, 10)
  const [y, m, d] = day.split('-').map(Number)
  if (!y || !m || !d) return day
  return new Intl.DateTimeFormat('pt-BR').format(new Date(y, m - 1, d))
}

export function formatMethodLabel(metodo) {
  const m = String(metodo || '')
  if (m === 'facial+liveness') return 'Facial + Vivacidade'
  if (m.includes('facial')) return 'Facial'
  return 'Código'
}

export function isFacialMethod(metodo) {
  return String(metodo || '').includes('facial')
}
