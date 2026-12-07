import { useEffect, useMemo, useRef, useState } from 'react'
import { useData } from '../context/DataContext'
import { DEFAULT_ESTADO, ESTADOS, normalizeEstado } from '../lib/estado'
import {
  formatKm,
  formatMoney,
  formatMoneyInput,
  normalizePlate,
  normalizeText,
  parseMoney,
  plateKey,
  round2,
  sumMaterials,
  todayISO,
} from '../lib/format'
import { downloadRepairPDF } from '../lib/pdf'
import { Icon } from './icons'
import { useToast } from './Toast'

let materialSequence = 0
function newMaterialRow(descripcion = '', precio = '') {
  materialSequence += 1
  return { key: `mat-${materialSequence}`, descripcion, precio }
}

function createClientHref({ nombre, matricula }) {
  const params = new URLSearchParams({ nuevo: '1', from: 'reparaciones' })
  if (nombre) params.set('nombre', nombre.trim())
  if (matricula) params.set('matricula', normalizePlate(matricula))
  return `#/clientes?${params.toString()}`
}

export default function RepairForm({
  initialClienteId = '',
  reparacion = null,
  onSaved,
  onCancel = null,
  compact = false,
}) {
  const { clientes } = useData()
  const toast = useToast()
  const editing = Boolean(reparacion)
  const initialCliente =
    clientes.find((cliente) => cliente.id === (reparacion?.clienteId || initialClienteId)) || null

  const [selectedId, setSelectedId] = useState(initialCliente?.id ?? '')
  const [clienteQuery, setClienteQuery] = useState(initialCliente?.nombre ?? '')
  const [matriculaQuery, setMatriculaQuery] = useState(initialCliente?.matricula ?? '')
  const [openCombo, setOpenCombo] = useState(null)
  const [fecha, setFecha] = useState(reparacion?.fecha || todayISO)
  const [estado, setEstado] = useState(() =>
    normalizeEstado(reparacion?.estado ?? DEFAULT_ESTADO),
  )
  const [km, setKm] = useState(() => {
    if (reparacion?.kilometros !== null && reparacion?.kilometros !== undefined) {
      return String(reparacion.kilometros)
    }
    return initialCliente?.kilometros !== null && initialCliente?.kilometros !== undefined
      ? String(initialCliente.kilometros)
      : ''
  })
  const [kmTouched, setKmTouched] = useState(editing)
  const [materiales, setMateriales] = useState(() => {
    const saved = reparacion?.materiales || []
    if (saved.length === 0) return [newMaterialRow()]
    return saved.map((material) =>
      newMaterialRow(material.descripcion, formatMoneyInput(material.precio)),
    )
  })
  const [total, setTotal] = useState(() => formatMoneyInput(reparacion?.total ?? 0))
  const [totalManual, setTotalManual] = useState(() => {
    if (!reparacion) return false
    const savedSum = sumMaterials(reparacion.materiales || [])
    return Math.abs(Number(reparacion.total || 0) - savedSum) > 0.004
  })
  const [errors, setErrors] = useState([])
  const [downloading, setDownloading] = useState(false)
  const alertRef = useRef(null)

  const selectedClient = clientes.find((cliente) => cliente.id === selectedId) || null
  const suma = useMemo(() => sumMaterials(materiales), [materiales])

  useEffect(() => {
    if (!totalManual) setTotal(formatMoneyInput(suma))
  }, [suma, totalManual])

  useEffect(() => {
    if (errors.length > 0) {
      alertRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [errors])

  const clienteResults = useMemo(() => {
    const text = normalizeText(clienteQuery)
    const plate = plateKey(clienteQuery)
    if (!text) return clientes.slice(0, 8)
    return clientes
      .filter(
        (cliente) =>
          normalizeText(cliente.nombre).includes(text) ||
          (plate && plateKey(cliente.matricula).includes(plate)),
      )
      .slice(0, 8)
  }, [clientes, clienteQuery])

  const matriculaResults = useMemo(() => {
    const plate = plateKey(matriculaQuery)
    if (!plate) return clientes.slice(0, 8)
    return clientes.filter((cliente) => plateKey(cliente.matricula).includes(plate)).slice(0, 8)
  }, [clientes, matriculaQuery])

  const noClienteMatch =
    !selectedClient && clienteQuery.trim().length >= 2 && clienteResults.length === 0
  const noMatriculaMatch =
    !selectedClient && matriculaQuery.trim().length >= 2 && matriculaResults.length === 0

  const selectCliente = (cliente) => {
    setSelectedId(cliente.id)
    setClienteQuery(cliente.nombre)
    setMatriculaQuery(cliente.matricula)
    if (!kmTouched) {
      setKm(
        cliente.kilometros !== null && cliente.kilometros !== undefined
          ? String(cliente.kilometros)
          : '',
      )
    }
    setOpenCombo(null)
    setErrors([])
  }

  const clearCliente = () => {
    setSelectedId('')
    setClienteQuery('')
    setMatriculaQuery('')
    setOpenCombo(null)
    if (!kmTouched) setKm('')
  }

  const handleClienteChange = (value) => {
    setClienteQuery(value)
    setOpenCombo('cliente')
    if (selectedId) {
      setSelectedId('')
      setMatriculaQuery('')
      if (!kmTouched) setKm('')
    }
  }

  const handleMatriculaChange = (value) => {
    setMatriculaQuery(value.toUpperCase())
    setOpenCombo('matricula')
    if (selectedId) {
      setSelectedId('')
      setClienteQuery('')
      if (!kmTouched) setKm('')
    }
  }

  const handleComboKeyDown = (event, type) => {
    if (event.key === 'Escape') {
      setOpenCombo(null)
      return
    }
    if (event.key !== 'Enter') return

    const list = type === 'cliente' ? clienteResults : matriculaResults
    if (openCombo === type && list.length > 0) {
      event.preventDefault()
      selectCliente(list[0])
    }
  }

  const updateMaterial = (key, field, value) => {
    const cleanValue = field === 'precio' ? value.replace(/[^\d.,]/g, '') : value
    setMateriales((previous) =>
      previous.map((material) =>
        material.key === key ? { ...material, [field]: cleanValue } : material,
      ),
    )
  }

  const removeMaterial = (key) => {
    setMateriales((previous) => previous.filter((material) => material.key !== key))
  }

  const addMaterial = () => {
    setMateriales((previous) => [...previous, newMaterialRow()])
  }

  const formatPriceOnBlur = (key) => {
    setMateriales((previous) =>
      previous.map((material) => {
        if (material.key !== key) return material
        if (String(material.precio).trim() === '') return material
        const price = parseMoney(material.precio)
        return {
          ...material,
          precio: Number.isFinite(price) ? formatMoneyInput(price) : material.precio,
        }
      }),
    )
  }

  const resetTotal = () => {
    setTotalManual(false)
    setTotal(formatMoneyInput(suma))
  }

  const formatTotalOnBlur = () => {
    if (total.trim() === '') {
      setTotal('0,00')
      return
    }
    const parsed = parseMoney(total)
    if (Number.isFinite(parsed)) setTotal(formatMoneyInput(parsed))
  }

  const validate = () => {
    const found = []

    if (!selectedClient) found.push('Selecciona un cliente existente de la lista.')

    if (!fecha) found.push('Indica la fecha de la reparación.')

    const kmNumber = Number(km)
    if (km === '' || !Number.isFinite(kmNumber) || kmNumber < 0) {
      found.push('Indica los kilómetros del vehículo.')
    }

    const filledMaterials = materiales.filter(
      (material) => material.descripcion.trim() !== '' || String(material.precio).trim() !== '',
    )

    if (filledMaterials.length === 0) {
      found.push('Añade al menos un material o concepto a la reparación.')
    }

    const materialsAreValid = filledMaterials.every((material) => {
      const price = parseMoney(material.precio)
      return (
        material.descripcion.trim() !== '' &&
        String(material.precio).trim() !== '' &&
        Number.isFinite(price) &&
        price >= 0
      )
    })

    if (filledMaterials.length > 0 && !materialsAreValid) {
      found.push('Cada material necesita un nombre y un precio válido.')
    }

    const totalNumber = total.trim() === '' ? suma : parseMoney(total)
    if (!Number.isFinite(totalNumber) || totalNumber < 0) {
      found.push('El total de la reparación no es válido.')
    }

    return found
  }

  const collectPayload = () => {
    const filledMaterials = materiales.filter(
      (material) => material.descripcion.trim() !== '' || String(material.precio).trim() !== '',
    )
    const totalNumber = total.trim() === '' ? suma : parseMoney(total)

    return {
      clienteId: selectedClient.id,
      clienteNombre: selectedClient.nombre,
      matricula: selectedClient.matricula,
      kilometros: Math.round(Number(km)),
      fecha,
      estado,
      materiales: filledMaterials.map((material) => ({
        descripcion: material.descripcion.trim(),
        precio: round2(parseMoney(material.precio)),
      })),
      total: round2(totalNumber),
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const found = validate()

    if (found.length > 0) {
      setErrors(found)
      return
    }

    setErrors([])
    onSaved(collectPayload())
  }

  const handleDownloadPDF = async () => {
    const found = validate()

    if (found.length > 0) {
      setErrors(found)
      return
    }

    setErrors([])
    setDownloading(true)

    try {
      await downloadRepairPDF({
        reparacion: collectPayload(),
        cliente: selectedClient,
      })
      toast('PDF de la hoja descargado')
    } catch {
      toast('No se pudo generar el PDF. Inténtalo de nuevo.', 'error')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <form
      className={compact ? 'repair-form-compact' : 'card repair-card-form'}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="section-head">
        <Icon name="car" size={17} />
        <h2>Vehículo</h2>
      </div>

      {clientes.length === 0 ? (
        <div className="callout">
          <div className="callout-icon">
            <Icon name="users" size={20} />
          </div>
          <div className="callout-text">
            <strong>Aún no hay clientes</strong>
            <p>Para crear una hoja de reparación primero da de alta al cliente y su vehículo.</p>
          </div>
          <a className="btn btn-ghost btn-sm" href={createClientHref({})}>
            <Icon name="plus" size={15} />
            Crear cliente
          </a>
        </div>
      ) : null}

      {errors.length > 0 ? (
        <div className="form-alert" role="alert" ref={alertRef}>
          <Icon name="alert" size={18} />
          <div>
            <strong>Revisa los datos</strong>
            <ul>
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <div className="field">
        <label htmlFor="reparacion-cliente">
          Cliente <span className="req">*</span>
        </label>
        <div className="combo">
          <div className="combo-input-wrap">
            <input
              id="reparacion-cliente"
              className={`input combo-input${selectedClient ? ' input-valid' : ''}`}
              type="text"
              autoComplete="off"
              placeholder="Busca por nombre o matrícula"
              value={clienteQuery}
              onChange={(event) => handleClienteChange(event.target.value)}
              onFocus={() => setOpenCombo('cliente')}
              onBlur={() => setOpenCombo(null)}
              onKeyDown={(event) => handleComboKeyDown(event, 'cliente')}
              role="combobox"
              aria-expanded={openCombo === 'cliente'}
              aria-controls="lista-clientes"
              aria-autocomplete="list"
            />
            {clienteQuery ? (
              <button
                type="button"
                className="combo-clear"
                onClick={clearCliente}
                aria-label="Quitar cliente seleccionado"
              >
                <Icon name="x" size={16} />
              </button>
            ) : null}
          </div>

          {openCombo === 'cliente' &&
          (clienteResults.length > 0 || clienteQuery.trim().length < 2) ? (
            <div
              className="combo-list"
              id="lista-clientes"
              role="listbox"
              aria-label="Clientes"
              onMouseDown={(event) => event.preventDefault()}
            >
              {clienteResults.length > 0 ? (
                clienteResults.map((cliente) => (
                  <button
                    key={cliente.id}
                    type="button"
                    role="option"
                    aria-selected={cliente.id === selectedId}
                    className="combo-option"
                    onClick={() => selectCliente(cliente)}
                  >
                    <span className="combo-name">{cliente.nombre}</span>
                    <span className="plate plate-sm">{cliente.matricula}</span>
                  </button>
                ))
              ) : (
                <div className="combo-empty">No hay clientes que coincidan.</div>
              )}
            </div>
          ) : null}
        </div>

        {noClienteMatch ? (
          <div className="combo-hint">
            <Icon name="alert" size={15} />
            <span>No existe ningún cliente con ese nombre. Primero debes crear el cliente.</span>
            <a className="link-btn" href={createClientHref({ nombre: clienteQuery })}>
              <Icon name="plus" size={14} />
              Crear cliente
            </a>
          </div>
        ) : (
          <p className="hint">Escribe para buscar entre los clientes existentes.</p>
        )}
      </div>

      <div className="field">
        <label htmlFor="reparacion-matricula">
          Matrícula <span className="req">*</span>
        </label>
        <div className="combo">
          <div className="combo-input-wrap">
            <input
              id="reparacion-matricula"
              className={`input combo-input plate-input${selectedClient ? ' input-valid' : ''}`}
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={12}
              placeholder="Busca por matrícula"
              value={matriculaQuery}
              onChange={(event) => handleMatriculaChange(event.target.value)}
              onFocus={() => setOpenCombo('matricula')}
              onBlur={() => setOpenCombo(null)}
              onKeyDown={(event) => handleComboKeyDown(event, 'matricula')}
              role="combobox"
              aria-expanded={openCombo === 'matricula'}
              aria-controls="lista-matriculas"
              aria-autocomplete="list"
            />
            {matriculaQuery ? (
              <button
                type="button"
                className="combo-clear"
                onClick={clearCliente}
                aria-label="Quitar matrícula"
              >
                <Icon name="x" size={16} />
              </button>
            ) : null}
          </div>

          {openCombo === 'matricula' &&
          (matriculaResults.length > 0 || matriculaQuery.trim().length < 2) ? (
            <div
              className="combo-list"
              id="lista-matriculas"
              role="listbox"
              aria-label="Matrículas"
              onMouseDown={(event) => event.preventDefault()}
            >
              {matriculaResults.length > 0 ? (
                matriculaResults.map((cliente) => (
                  <button
                    key={cliente.id}
                    type="button"
                    role="option"
                    aria-selected={cliente.id === selectedId}
                    className="combo-option"
                    onClick={() => selectCliente(cliente)}
                  >
                    <span className="combo-name">{cliente.nombre}</span>
                    <span className="plate plate-sm">{cliente.matricula}</span>
                  </button>
                ))
              ) : (
                <div className="combo-empty">No hay matrículas que coincidan.</div>
              )}
            </div>
          ) : null}
        </div>

        {noMatriculaMatch ? (
          <div className="combo-hint">
            <Icon name="alert" size={15} />
            <span>Esa matrícula no está registrada. Primero debes crear el cliente.</span>
            <a className="link-btn" href={createClientHref({ matricula: matriculaQuery })}>
              <Icon name="plus" size={14} />
              Crear cliente
            </a>
          </div>
        ) : (
          <p className="hint">Solo puedes usar matrículas de clientes existentes.</p>
        )}
      </div>

      {selectedClient ? (
        <div className="vehicle-card">
          <div className="vehicle-top">
            <span className="plate">{selectedClient.matricula}</span>
            <strong>{selectedClient.nombre}</strong>
          </div>
          <dl className="meta-grid">
            <div>
              <dt>Teléfono</dt>
              <dd>
                {selectedClient.telefono ? (
                  <a href={`tel:${selectedClient.telefono}`}>{selectedClient.telefono}</a>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div>
              <dt>Kilómetros</dt>
              <dd>{formatKm(selectedClient.kilometros)}</dd>
            </div>
            <div>
              <dt>Nº de bastidor</dt>
              <dd className="mono">{selectedClient.bastidor || '—'}</dd>
            </div>
            <div>
              <dt>Motor</dt>
              <dd>
                {[selectedClient.codigoMotor, selectedClient.potencia].filter(Boolean).join(' · ') ||
                  '—'}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}

      <div className="section-head">
        <Icon name="calendar" size={17} />
        <h2>Reparación</h2>
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="reparacion-fecha">
            Fecha <span className="req">*</span>
          </label>
          <input
            id="reparacion-fecha"
            className="input"
            type="date"
            value={fecha}
            onChange={(event) => setFecha(event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="reparacion-km">
            Kilómetros <span className="req">*</span>
          </label>
          <input
            id="reparacion-km"
            className="input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Ej. 185500"
            value={km}
            onChange={(event) => {
              setKmTouched(true)
              setKm(event.target.value.replace(/\D/g, ''))
            }}
          />
        </div>

        <div className="field">
          <label htmlFor="reparacion-estado">Estado</label>
          <div className="select-estado">
            <span className={`status-dot status-dot-${estado}`} aria-hidden="true" />
            <select
              id="reparacion-estado"
              className="input"
              value={estado}
              onChange={(event) => setEstado(normalizeEstado(event.target.value))}
            >
              {ESTADOS.map((opcion) => (
                <option key={opcion.value} value={opcion.value}>
                  {opcion.label}
                </option>
              ))}
            </select>
          </div>
          <p className="hint">Puedes cambiarlo ahora o al editar la hoja.</p>
        </div>
      </div>

      <div className="section-head">
        <Icon name="file" size={17} />
        <h2>Materiales</h2>
      </div>

      <div className="materials">
        {materiales.map((material, index) => (
          <div className="material-row" key={material.key}>
            <input
              className="input"
              type="text"
              autoComplete="off"
              placeholder="Material o concepto"
              aria-label={`Material ${index + 1}`}
              value={material.descripcion}
              onChange={(event) => updateMaterial(material.key, 'descripcion', event.target.value)}
            />
            <div className="price-wrap">
              <input
                className="input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0,00"
                aria-label={`Precio del material ${index + 1}`}
                value={material.precio}
                onChange={(event) => updateMaterial(material.key, 'precio', event.target.value)}
                onBlur={() => formatPriceOnBlur(material.key)}
              />
              <span>€</span>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => removeMaterial(material.key)}
              aria-label={`Quitar material ${index + 1}`}
            >
              <Icon name="trash" size={16} />
            </button>
          </div>
        ))}
      </div>

      <button type="button" className="add-material" onClick={addMaterial}>
        <Icon name="plus" size={15} />
        Añadir material
      </button>

      <div className="total-box">
        <div className="total-label">
          <span>Total de la reparación</span>
          <small>Suma de materiales: {formatMoney(suma)}</small>
        </div>
        <div className="total-input-wrap">
          <input
            type="text"
            inputMode="decimal"
            aria-label="Total de la reparación"
            value={total}
            onChange={(event) => {
              setTotalManual(true)
              setTotal(event.target.value.replace(/[^\d.,]/g, ''))
            }}
            onFocus={(event) => event.target.select()}
            onBlur={formatTotalOnBlur}
          />
          <span className="currency">€</span>
        </div>
      </div>

      {totalManual ? (
        <button type="button" className="link-btn total-reset" onClick={resetTotal}>
          <Icon name="refresh" size={13} />
          Usar la suma de materiales ({formatMoney(suma)})
        </button>
      ) : (
        <p className="hint total-hint">El total se calcula solo, pero puedes editarlo.</p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary btn-block submit-repair">
          <Icon name="check" size={18} />
          {editing ? 'Guardar cambios' : 'Guardar hoja de reparación'}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-block"
          onClick={handleDownloadPDF}
          disabled={downloading}
          aria-busy={downloading}
        >
          <Icon name="download" size={17} />
          {downloading ? 'Generando PDF…' : 'Descargar PDF'}
        </button>
        {onCancel ? (
          <button
            type="button"
            className="btn btn-ghost btn-block form-cancel"
            onClick={onCancel}
          >
            Cancelar
          </button>
        ) : null}
      </div>
    </form>
  )
}
