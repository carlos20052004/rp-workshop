import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { normalizeEstado } from '../lib/estado'
import { nextRepairCode, normalizePlate, round2, sumMaterials, uid } from '../lib/format'
import { STORAGE_KEY, loadDB, sanitizeDB, saveDB } from '../lib/storage'

const DataContext = createContext(null)

function cleanCliente(data) {
  const km = Number(data.kilometros)
  return {
    nombre: String(data.nombre ?? '').trim().replace(/\s+/g, ' '),
    matricula: normalizePlate(data.matricula),
    telefono: String(data.telefono ?? '').trim(),
    bastidor: String(data.bastidor ?? '').trim().toUpperCase(),
    codigoMotor: String(data.codigoMotor ?? '').trim().toUpperCase(),
    potencia: String(data.potencia ?? '').trim(),
    kilometros:
      data.kilometros === '' || data.kilometros === null || data.kilometros === undefined || !Number.isFinite(km)
        ? null
        : Math.round(km),
  }
}

function cleanReparacion(data) {
  const materiales = (data.materiales || [])
    .map((material) => ({
      descripcion: String(material.descripcion ?? '').trim(),
      precio: round2(Number(material.precio) || 0),
    }))
    .filter((material) => material.descripcion)

  const km = Number(data.kilometros)

  return {
    clienteId: String(data.clienteId ?? ''),
    clienteNombre: String(data.clienteNombre ?? '').trim(),
    matricula: normalizePlate(data.matricula),
    kilometros: Number.isFinite(km) ? Math.round(km) : null,
    fecha: String(data.fecha ?? ''),
    estado: normalizeEstado(data.estado),
    materiales,
    total: Number.isFinite(Number(data.total)) ? round2(Number(data.total)) : sumMaterials(materiales),
  }
}

export function DataProvider({ children }) {
  const [db, setDb] = useState(loadDB)

  useEffect(() => {
    saveDB(db)
  }, [db])

  // Si la app se abre en dos pestañas, mantenemos los datos sincronizados.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return
      try {
        setDb(sanitizeDB(JSON.parse(event.newValue)))
      } catch {
        /* ignoramos una escritura externa inválida */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const addCliente = useCallback((data) => {
    const cliente = {
      ...cleanCliente(data),
      id: uid('cli'),
      creadoEn: new Date().toISOString(),
    }
    setDb((previous) => ({ ...previous, clientes: [...previous.clientes, cliente] }))
    return cliente
  }, [])

  const updateCliente = useCallback((id, data) => {
    const clean = cleanCliente(data)
    setDb((previous) => ({
      ...previous,
      clientes: previous.clientes.map((cliente) =>
        cliente.id === id ? { ...cliente, ...clean } : cliente,
      ),
    }))
  }, [])

  const deleteCliente = useCallback((id) => {
    setDb((previous) => ({
      ...previous,
      clientes: previous.clientes.filter((cliente) => cliente.id !== id),
    }))
  }, [])

  const addReparacion = useCallback(
    (data) => {
      const clean = cleanReparacion(data)
      const reparacion = {
        ...clean,
        id: uid('rep'),
        codigo: nextRepairCode(db.reparaciones),
        creadoEn: new Date().toISOString(),
      }

      setDb((previous) => {
        const clientes = previous.clientes.map((cliente) => {
          if (cliente.id !== reparacion.clienteId) return cliente
          if (!Number.isFinite(Number(reparacion.kilometros))) return cliente
          if (Number(reparacion.kilometros) <= Number(cliente.kilometros ?? -1)) return cliente
          return { ...cliente, kilometros: reparacion.kilometros }
        })

        return {
          ...previous,
          clientes,
          reparaciones: [reparacion, ...previous.reparaciones],
        }
      })

      return reparacion
    },
    [db.reparaciones],
  )

  const updateReparacion = useCallback((id, data) => {
    const clean = cleanReparacion(data)

    setDb((previous) => {
      const reparaciones = previous.reparaciones.map((reparacion) =>
        reparacion.id === id
          ? { ...reparacion, ...clean, editadoEn: new Date().toISOString() }
          : reparacion,
      )

      const clientes = previous.clientes.map((cliente) => {
        if (cliente.id !== clean.clienteId) return cliente
        if (!Number.isFinite(Number(clean.kilometros))) return cliente
        if (Number(clean.kilometros) <= Number(cliente.kilometros ?? -1)) return cliente
        return { ...cliente, kilometros: clean.kilometros }
      })

      return { ...previous, clientes, reparaciones }
    })
  }, [])

  const deleteReparacion = useCallback((id) => {
    setDb((previous) => ({
      ...previous,
      reparaciones: previous.reparaciones.filter((reparacion) => reparacion.id !== id),
    }))
  }, [])

  const replaceDB = useCallback((data) => {
    setDb(sanitizeDB(data))
  }, [])

  const value = useMemo(
    () => ({
      db,
      clientes: db.clientes,
      reparaciones: db.reparaciones,
      addCliente,
      updateCliente,
      deleteCliente,
      addReparacion,
      updateReparacion,
      deleteReparacion,
      replaceDB,
    }),
    [
      db,
      addCliente,
      updateCliente,
      deleteCliente,
      addReparacion,
      updateReparacion,
      deleteReparacion,
      replaceDB,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useData debe usarse dentro de DataProvider')
  return context
}
