import { normalizeEstado } from './estado'
import { normalizePlate, round2, sumMaterials, todayISO, uid } from './format'

export const STORAGE_KEY = 'rpworkshop.db.v1'

export const EMPTY_DB = {
  version: 1,
  clientes: [],
  reparaciones: [],
}

function text(value) {
  return typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value)
}

function numberOrNull(value) {
  if (value === '' || value === null || value === undefined) return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

/**
 * Deja cualquier objeto con forma de base de datos en un estado seguro.
 * Se usa al cargar de localStorage y al restaurar una copia JSON.
 */
export function sanitizeDB(raw) {
  const clientesRaw = Array.isArray(raw?.clientes) ? raw.clientes : []
  const reparacionesRaw = Array.isArray(raw?.reparaciones) ? raw.reparaciones : []

  const clientes = clientesRaw
    .filter((cliente) => cliente && typeof cliente === 'object')
    .map((cliente) => ({
      id: text(cliente.id) || uid('cli'),
      nombre: text(cliente.nombre).trim().replace(/\s+/g, ' '),
      matricula: normalizePlate(cliente.matricula),
      telefono: text(cliente.telefono).trim(),
      bastidor: text(cliente.bastidor).trim().toUpperCase(),
      codigoMotor: text(cliente.codigoMotor).trim().toUpperCase(),
      potencia: text(cliente.potencia).trim(),
      kilometros: numberOrNull(cliente.kilometros),
      creadoEn: text(cliente.creadoEn) || new Date().toISOString(),
    }))
    .filter((cliente) => cliente.nombre && cliente.matricula)

  const reparaciones = reparacionesRaw
    .filter((reparacion) => reparacion && typeof reparacion === 'object')
    .map((reparacion) => {
      const materiales = (Array.isArray(reparacion.materiales) ? reparacion.materiales : [])
        .filter((material) => material && typeof material === 'object')
        .map((material) => ({
          descripcion: text(material.descripcion).trim(),
          precio: round2(Number(material.precio) || 0),
        }))
        .filter((material) => material.descripcion)

      const total = Number(reparacion.total)

      return {
        id: text(reparacion.id) || uid('rep'),
        codigo: text(reparacion.codigo),
        clienteId: text(reparacion.clienteId),
        clienteNombre: text(reparacion.clienteNombre).trim(),
        matricula: normalizePlate(reparacion.matricula),
        kilometros: numberOrNull(reparacion.kilometros),
        fecha: text(reparacion.fecha),
        estado: normalizeEstado(reparacion.estado),
        materiales,
        total: Number.isFinite(total) ? round2(total) : sumMaterials(materiales),
        creadoEn: text(reparacion.creadoEn) || new Date().toISOString(),
        editadoEn: text(reparacion.editadoEn),
      }
    })
    .filter((reparacion) => reparacion.fecha && reparacion.matricula)

  return { ...EMPTY_DB, clientes, reparaciones }
}

export function loadDB() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY_DB
    return sanitizeDB(JSON.parse(raw))
  } catch (error) {
    console.warn('No se pudieron leer los datos guardados.', error)
    return EMPTY_DB
  }
}

export function saveDB(db) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
    return true
  } catch (error) {
    console.error('No se pudieron guardar los datos.', error)
    return false
  }
}

export function parseImportedDB(rawText) {
  let data
  try {
    data = JSON.parse(rawText)
  } catch {
    throw new Error('El archivo no es un JSON válido.')
  }

  if (!data || !Array.isArray(data.clientes) || !Array.isArray(data.reparaciones)) {
    throw new Error('El archivo no tiene el formato de copia de RP Workshop.')
  }

  return sanitizeDB(data)
}

export function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function downloadDB(db) {
  downloadJSON(db, `rp-workshop-completo-${todayISO()}.json`)
}

export function downloadClientes(clientes) {
  downloadJSON(
    {
      tipo: 'clientes',
      version: 1,
      generadoEn: new Date().toISOString(),
      clientes,
    },
    `rp-workshop-clientes-${todayISO()}.json`,
  )
}

export function downloadReparaciones(reparaciones) {
  downloadJSON(
    {
      tipo: 'reparaciones',
      version: 1,
      generadoEn: new Date().toISOString(),
      reparaciones,
    },
    `rp-workshop-reparaciones-${todayISO()}.json`,
  )
}
