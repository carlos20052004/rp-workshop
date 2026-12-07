export const ESTADOS = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'activo', label: 'Activo' },
  { value: 'finalizado', label: 'Finalizado' },
]

export const DEFAULT_ESTADO = 'pendiente'

const VALORES = new Set(ESTADOS.map((estado) => estado.value))

export function normalizeEstado(value) {
  return VALORES.has(value) ? value : DEFAULT_ESTADO
}

export function estadoLabel(value) {
  return ESTADOS.find((estado) => estado.value === normalizeEstado(value)).label
}
