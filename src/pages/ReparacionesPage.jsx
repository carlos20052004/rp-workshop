import { useEffect, useMemo, useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog'
import Modal from '../components/Modal'
import RepairForm from '../components/RepairForm'
import StatusBadge from '../components/StatusBadge'
import { Icon } from '../components/icons'
import { useToast } from '../components/Toast'
import { useData } from '../context/DataContext'
import { ESTADOS, normalizeEstado } from '../lib/estado'
import {
  dateBadge,
  formatDate,
  formatDateLong,
  formatDateTime,
  formatKm,
  formatMoney,
  normalizeText,
  plateKey,
  round2,
} from '../lib/format'
import { downloadRepairPDF } from '../lib/pdf'

export default function ReparacionesPage({ params }) {
  const { reparaciones, clientes, addReparacion, updateReparacion, deleteReparacion } = useData()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState('')
  const [sort, setSort] = useState('recientes')
  const [toDelete, setToDelete] = useState(null)
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(null)
  const [pdfId, setPdfId] = useState('')
  const requestKey = params?.toString() || ''

  // Si venimos de crear un cliente desde el formulario, abrimos la nueva hoja.
  useEffect(() => {
    if (!params) return
    if (params.get('crear') !== '1' && params.get('nuevo') !== '1') return
    setCreating({ clienteId: params.get('cliente') || '' })
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}#/reparaciones`,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey])

  const filtered = useMemo(() => {
    const text = normalizeText(query)
    const plate = plateKey(query)

    return reparaciones
      .filter((reparacion) => {
        const textMatches =
          (!text && !plate) ||
          normalizeText(reparacion.clienteNombre).includes(text) ||
          (plate && plateKey(reparacion.matricula).includes(plate))
        const dateMatches =
          (!desde || reparacion.fecha >= desde) && (!hasta || reparacion.fecha <= hasta)
        const estadoMatches =
          !estadoFiltro || normalizeEstado(reparacion.estado) === estadoFiltro
        return textMatches && dateMatches && estadoMatches
      })
      .sort((a, b) => {
        const comparison =
          String(b.fecha || '').localeCompare(String(a.fecha || '')) ||
          String(b.creadoEn || '').localeCompare(String(a.creadoEn || ''))
        return sort === 'antiguas' ? -comparison : comparison
      })
  }, [reparaciones, query, desde, hasta, estadoFiltro, sort])

  const filteredTotal = useMemo(
    () => round2(filtered.reduce((total, reparacion) => total + (Number(reparacion.total) || 0), 0)),
    [filtered],
  )

  const hasFilters = Boolean(query.trim() || desde || hasta || estadoFiltro)

  const clearFilters = () => {
    setQuery('')
    setDesde('')
    setHasta('')
    setEstadoFiltro('')
  }

  const confirmDelete = () => {
    if (!toDelete) return
    deleteReparacion(toDelete.id)
    toast('Hoja de reparación eliminada')
    setToDelete(null)
  }

  const handleCreateSaved = (data) => {
    addReparacion(data)
    toast('Hoja de reparación guardada')
    setCreating(null)
    setQuery('')
    setDesde('')
    setHasta('')
    setEstadoFiltro('')
    setSort('recientes')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleEditSaved = (data) => {
    if (!editing) return
    updateReparacion(editing.id, data)
    toast('Hoja de reparación actualizada')
    setEditing(null)
  }

  const downloadPDF = async (reparacion) => {
    setPdfId(reparacion.id)
    try {
      await downloadRepairPDF({
        reparacion,
        cliente: clientes.find((cliente) => cliente.id === reparacion.clienteId) || null,
      })
      toast('PDF de la hoja descargado')
    } catch {
      toast('No se pudo generar el PDF. Inténtalo de nuevo.', 'error')
    } finally {
      setPdfId('')
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">
            <span className="eyebrow-line" />
            Historial
          </p>
          <h1>Reparaciones</h1>
          <p className="page-sub">
            {reparaciones.length}{' '}
            {reparaciones.length === 1 ? 'hoja registrada' : 'hojas registradas'}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setCreating({ clienteId: '' })}
        >
          <Icon name="plus" size={16} />
          Nueva hoja
        </button>
      </div>

      {reparaciones.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">
            <Icon name="clipboard" size={24} />
          </div>
          <h2>Sin hojas todavía</h2>
          <p>Crea la primera hoja de reparación para empezar el historial.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setCreating({ clienteId: '' })}
          >
            <Icon name="plus" size={17} />
            Crear la primera hoja
          </button>
        </div>
      ) : (
        <>
          <div className="card filters">
            <div className="search">
              <Icon name="search" size={18} />
              <input
                className="input"
                type="search"
                placeholder="Buscar por cliente o matrícula"
                aria-label="Buscar reparaciones por cliente o matrícula"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>

            <div className="status-filter" role="group" aria-label="Filtrar por estado">
              <button
                type="button"
                className={`status-chip${estadoFiltro === '' ? ' active' : ''}`}
                aria-pressed={estadoFiltro === ''}
                onClick={() => setEstadoFiltro('')}
              >
                Todas
              </button>
              {ESTADOS.map((opcion) => (
                <button
                  key={opcion.value}
                  type="button"
                  className={`status-chip${estadoFiltro === opcion.value ? ' active' : ''}`}
                  aria-pressed={estadoFiltro === opcion.value}
                  onClick={() => setEstadoFiltro(opcion.value)}
                >
                  <span
                    className={`status-dot status-dot-${opcion.value}`}
                    aria-hidden="true"
                  />
                  {opcion.label}
                </button>
              ))}
            </div>

            <div className="date-range">
              <label className="mini-field">
                <span>Desde</span>
                <input
                  className="input"
                  type="date"
                  value={desde}
                  onChange={(event) => setDesde(event.target.value)}
                />
              </label>
              <label className="mini-field">
                <span>Hasta</span>
                <input
                  className="input"
                  type="date"
                  value={hasta}
                  onChange={(event) => setHasta(event.target.value)}
                />
              </label>
            </div>

            <label className="mini-field">
              <span>Ordenar por fecha</span>
              <select
                className="input"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="recientes">Más recientes primero</option>
                <option value="antiguas">Más antiguas primero</option>
              </select>
            </label>

            {hasFilters ? (
              <button type="button" className="link-btn filters-clear" onClick={clearFilters}>
                <Icon name="x" size={13} />
                Limpiar filtros
              </button>
            ) : null}
          </div>

          {filtered.length === 0 ? (
            <div className="empty empty-small">
              <div className="empty-icon">
                <Icon name="search" size={22} />
              </div>
              <h2>Sin resultados</h2>
              <p>No hay hojas que coincidan con los filtros.</p>
              <button type="button" className="link-btn" onClick={clearFilters}>
                Limpiar filtros
              </button>
            </div>
          ) : (
            <>
              <div className="results-bar">
                <span>
                  <strong>{filtered.length}</strong> {filtered.length === 1 ? 'hoja' : 'hojas'}
                </span>
                <span className="results-total">
                  Total <strong>{formatMoney(filteredTotal)}</strong>
                </span>
              </div>

              <div className="stack">
                {filtered.map((reparacion) => (
                  <RepairCard
                    key={reparacion.id}
                    reparacion={reparacion}
                    cliente={
                      clientes.find((cliente) => cliente.id === reparacion.clienteId) || null
                    }
                    onEdit={() => setEditing(reparacion)}
                    onDelete={setToDelete}
                    onDownload={() => downloadPDF(reparacion)}
                    downloading={pdfId === reparacion.id}
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}

      {creating ? (
        <Modal title="Nueva hoja de reparación" onClose={() => setCreating(null)}>
          <RepairForm
            initialClienteId={creating.clienteId}
            compact
            onCancel={() => setCreating(null)}
            onSaved={handleCreateSaved}
          />
        </Modal>
      ) : null}

      {editing ? (
        <Modal title="Editar hoja de reparación" onClose={() => setEditing(null)}>
          <RepairForm
            key={editing.id}
            reparacion={editing}
            compact
            onCancel={() => setEditing(null)}
            onSaved={handleEditSaved}
          />
        </Modal>
      ) : null}

      {toDelete ? (
        <ConfirmDialog
          title="Eliminar hoja de reparación"
          confirmLabel="Eliminar"
          danger
          onConfirm={confirmDelete}
          onClose={() => setToDelete(null)}
        >
          <p>
            ¿Eliminar la hoja de <strong>{toDelete.clienteNombre}</strong> (
            <span className="plate plate-sm">{toDelete.matricula}</span>) del{' '}
            {formatDate(toDelete.fecha)}?
          </p>
          <p className="hint">
            Total de la hoja: {formatMoney(toDelete.total)}. Esta acción no se puede deshacer.
          </p>
        </ConfirmDialog>
      ) : null}
    </div>
  )
}

function RepairCard({ reparacion, cliente, onEdit, onDelete, onDownload, downloading }) {
  const badge = dateBadge(reparacion.fecha)

  return (
    <details className="repair-card">
      <summary>
        <div className="date-badge" aria-hidden="true">
          <strong>{badge.day}</strong>
          <span>{badge.month}</span>
        </div>

        <div className="repair-main">
          <h2>{reparacion.clienteNombre || 'Cliente'}</h2>
          <div className="repair-sub">
            <StatusBadge estado={reparacion.estado} />
            <span className="plate plate-sm">{reparacion.matricula}</span>
            <span>{formatDate(reparacion.fecha)}</span>
            <span>{formatKm(reparacion.kilometros)}</span>
          </div>
        </div>

        <div className="repair-right">
          <span className="repair-total">{formatMoney(reparacion.total)}</span>
          <Icon name="chevronDown" size={16} className="chevron" />
        </div>
      </summary>

      <div className="repair-detail">
        <dl className="detail-grid">
          <div>
            <dt>Código</dt>
            <dd className="mono">{reparacion.codigo || '—'}</dd>
          </div>
          <div>
            <dt>Fecha</dt>
            <dd>{formatDateLong(reparacion.fecha)}</dd>
          </div>
          <div>
            <dt>Kilómetros</dt>
            <dd>{formatKm(reparacion.kilometros)}</dd>
          </div>
          <div>
            <dt>Registrada</dt>
            <dd>{formatDateTime(reparacion.creadoEn)}</dd>
          </div>
          <div>
            <dt>Estado</dt>
            <dd>
              <StatusBadge estado={reparacion.estado} />
            </dd>
          </div>
        </dl>

        <h3>Cliente y vehículo</h3>
        <dl className="detail-grid">
          <div>
            <dt>Cliente</dt>
            <dd>{reparacion.clienteNombre || '—'}</dd>
          </div>
          <div>
            <dt>Matrícula</dt>
            <dd className="mono">{reparacion.matricula || '—'}</dd>
          </div>
          <div>
            <dt>Teléfono</dt>
            <dd>
              {cliente?.telefono ? (
                <a href={`tel:${cliente.telefono}`}>{cliente.telefono}</a>
              ) : (
                '—'
              )}
            </dd>
          </div>
          <div>
            <dt>Nº de bastidor</dt>
            <dd className="mono">{cliente?.bastidor || '—'}</dd>
          </div>
          <div>
            <dt>Motor</dt>
            <dd>
              {[cliente?.codigoMotor, cliente?.potencia].filter(Boolean).join(' · ') || '—'}
            </dd>
          </div>
          <div>
            <dt>Km del cliente</dt>
            <dd>{formatKm(cliente?.kilometros)}</dd>
          </div>
        </dl>

        {reparacion.editadoEn ? (
          <p className="hint detail-edited">
            Última edición: {formatDateTime(reparacion.editadoEn)}
          </p>
        ) : null}

        <h3>Materiales empleados</h3>
        <ul className="material-lines">
          {reparacion.materiales.length > 0 ? (
            reparacion.materiales.map((material, index) => (
              <li className="material-line" key={`${material.descripcion}-${index}`}>
                <span>{material.descripcion}</span>
                <span className="price">{formatMoney(material.precio)}</span>
              </li>
            ))
          ) : (
            <li className="material-line muted">Sin materiales registrados</li>
          )}
        </ul>

        <div className="detail-total">
          <span>Total</span>
          <strong>{formatMoney(reparacion.total)}</strong>
        </div>

        <div className="detail-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onEdit}>
            <Icon name="pencil" size={14} />
            Editar
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onDownload}
            disabled={downloading}
            aria-busy={downloading}
          >
            <Icon name="download" size={14} />
            {downloading ? 'Generando PDF…' : 'Descargar PDF'}
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onDelete(reparacion)}
          >
            <Icon name="trash" size={14} />
            Eliminar hoja
          </button>
        </div>
      </div>
    </details>
  )
}
