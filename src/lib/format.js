const MONTHS_SHORT = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
const MONTHS_LONG = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

const moneyFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const integerFormatter = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 })

export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function normalizePlate(value) {
  return String(value ?? '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Clave de comparación de matrículas: sin espacios ni guiones. */
export function plateKey(value) {
  return normalizePlate(value).replace(/[\s-]/g, '')
}

export function formatMoney(value) {
  const number = Number(value)
  return moneyFormatter.format(Number.isFinite(number) ? number : 0)
}

export function formatMoneyInput(value) {
  const number = Number(value)
  return (Number.isFinite(number) ? number : 0).toFixed(2).replace('.', ',')
}

export function parseMoney(value) {
  if (typeof value === 'number') return value
  let text = String(value ?? '').replace(/[€\s]/g, '')
  if (!text) return 0

  const lastComma = text.lastIndexOf(',')
  const lastDot = text.lastIndexOf('.')

  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) {
      text = text.replace(/\./g, '').replace(',', '.')
    } else {
      text = text.replace(/,/g, '')
    }
  } else if (lastComma > -1) {
    text = text.replace(/\./g, '').replace(/,/g, '.')
  }

  const number = Number(text)
  return Number.isFinite(number) ? number : NaN
}

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100
}

export function formatKm(value) {
  const number = Number(value)
  if (value === '' || value === null || value === undefined || !Number.isFinite(number)) return '—'
  return `${integerFormatter.format(number)} km`
}

export function todayISO() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatDate(isoDate) {
  const parts = String(isoDate ?? '').split('-')
  if (parts.length !== 3) return '—'
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export function formatDateLong(isoDate) {
  const parts = String(isoDate ?? '').split('-')
  if (parts.length !== 3) return '—'
  const day = Number(parts[2])
  const month = MONTHS_LONG[Number(parts[1]) - 1] || ''
  return `${day} de ${month} de ${parts[0]}`
}

const dateTimeFormatter = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** Formatea una marca de tiempo ISO (creadoEn, editadoEn) para mostrarla. */
export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date)
}

export function dateBadge(isoDate) {
  const parts = String(isoDate ?? '').split('-')
  if (parts.length !== 3) return { day: '--', month: '' }
  return {
    day: parts[2],
    month: MONTHS_SHORT[Number(parts[1]) - 1] || '',
  }
}

export function uid(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 9)}`
}

export function sumMaterials(materials = []) {
  return round2(
    materials.reduce((total, material) => {
      const price = parseMoney(material?.precio)
      return total + (Number.isFinite(price) ? price : 0)
    }, 0),
  )
}

export function nextRepairCode(repairs = []) {
  const highest = repairs.reduce((max, repair) => {
    const match = /(\d+)\s*$/.exec(String(repair?.codigo ?? ''))
    return match ? Math.max(max, Number(match[1])) : max
  }, 0)
  return `RP-${String(highest + 1).padStart(4, '0')}`
}

/** Convierte un valor numérico en entero para kilómetros. */
export function toKm(value) {
  const number = Number(String(value ?? '').replace(/\./g, '').replace(/\D/g, ''))
  return Number.isFinite(number) ? Math.round(number) : null
}
