import { useEffect, useMemo, useRef, useState } from 'react'
import ClientForm from '../components/ClientForm'
import ConfirmDialog from '../components/ConfirmDialog'
import Modal, { ModalActions } from '../components/Modal'
import { Icon } from '../components/icons'
import { useToast } from '../components/Toast'
import { useData } from '../context/DataContext'
import { formatKm, normalizeText, plateKey } from '../lib/format'
import { navigate } from '../lib/router'

export default function ClientesPage({ params }) {
  const { clientes, reparaciones, addCliente, updateCliente, deleteCliente } = useData()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [prefill, setPrefill] = useState({})
  const [toDelete, setToDelete] = useState(null)
  const [blocked, setBlocked] = useState(null)
  const fromRef = useRef('')

  const requestKey = params.toString()

  useEffect(() => {
    if (params.get('nuevo') !== '1') return
    fromRef.current = params.get('from') || ''
    setEditing(null)
    setPrefill({
      nombre: params.get('nombre') || '',
      matricula: params.get('matricula') || '',
    })
    setFormOpen(true)
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}#/clientes`,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey])

  const filtered = useMemo(() => {
    const text = normalizeText(search)
    const plate = plateKey(search)
    return clientes
      .filter(
        (cliente) =>
          !text ||
          normalizeText(cliente.nombre).includes(text) ||
          (plate && plateKey(cliente.matricula).includes(plate)) ||
          normalizeText(cliente.telefono).includes(text),
      )
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }))
  }, [clientes, search])

  const openNew = () => {
    fromRef.current = ''
    setEditing(null)
    setPrefill({})
    setFormOpen(true)
  }

  const openEdit = (cliente) => {
    fromRef.current = ''
    setEditing(cliente)
    setPrefill({})
    setFormOpen(true)
  }

  const handleSaved = (data) => {
    if (editing) {
      updateCliente(editing.id, data)
      toast('Cliente actualizado')
      setFormOpen(false)
      return
    }

    const created = addCliente(data)
    toast('Cliente creado')
    setFormOpen(false)

    if (fromRef.current === 'reparaciones' || fromRef.current === 'inicio') {
      fromRef.current = ''
      navigate(`/reparaciones?cliente=${created.id}&crear=1`)
    }
  }

  const askDelete = (cliente) => {
    const count = reparaciones.filter((reparacion) => reparacion.clienteId === cliente.id).length
    if (count > 0) {
      setBlocked({ cliente, count })
      return
    }
    setToDelete(cliente)
  }

  const confirmDelete = () => {
    if (!toDelete) return
    deleteCliente(toDelete.id)
    toast('Cliente eliminado')
    setToDelete(null)
  }

  const repairsOf = (clienteId) =>
    reparaciones.filter((reparacion) => reparacion.clienteId === clienteId).length

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">
            <span className="eyebrow-line" />
            Taller
          </p>
          <h1>Clientes</h1>
          <p className="page-sub">
            {clientes.length} {clientes.length === 1 ? 'cliente registrado' : 'clientes registrados'}
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>
          <Icon name="plus" size={16} />
          Nuevo
        </button>
      </div>

      {clientes.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">
            <Icon name="users" size={24} />
          </div>
          <h2>Sin clientes todavía</h2>
          <p>Añade el primer cliente con su vehículo para empezar a crear hojas de reparación.</p>
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Icon name="plus" size={17} />
            Crear el primer cliente
          </button>
        </div>
      ) : (
        <>
          <div className="search">
            <Icon name="search" size={18} />
            <input
              className="input"
              type="search"
              placeholder="Buscar por nombre, matrícula o teléfono"
              aria-label="Buscar clientes"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {filtered.length === 0 ? (
            <div className="empty empty-small">
              <div className="empty-icon">
                <Icon name="search" size={22} />
              </div>
              <h2>Sin resultados</h2>
              <p>No hay clientes que coincidan con «{search.trim()}».</p>
              <button type="button" className="link-btn" onClick={() => setSearch('')}>
                Limpiar búsqueda
              </button>
            </div>
          ) : (
            <div className="stack">
              {filtered.map((cliente) => {
                const count = repairsOf(cliente.id)
                return (
                  <article className="card client-card" key={cliente.id}>
                    <div className="client-top">
                      <div className="client-identity">
                        <h2>{cliente.nombre}</h2>
                        <span className="plate">{cliente.matricula}</span>
                      </div>
                      <span className="client-km">
                        <Icon name="gauge" size={14} />
                        {formatKm(cliente.kilometros)}
                      </span>
                    </div>

                    <dl className="meta-grid">
                      <div>
                        <dt>Teléfono</dt>
                        <dd>
                          {cliente.telefono ? (
                            <a href={`tel:${cliente.telefono}`}>{cliente.telefono}</a>
                          ) : (
                            '—'
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>Nº de bastidor</dt>
                        <dd className="mono">{cliente.bastidor || '—'}</dd>
                      </div>
                      <div>
                        <dt>Código de motor</dt>
                        <dd>{cliente.codigoMotor || '—'}</dd>
                      </div>
                      <div>
                        <dt>Potencia</dt>
                        <dd>{cliente.potencia || '—'}</dd>
                      </div>
                    </dl>

                    <div className="card-actions">
                      <span className="repair-count">
                        {count} {count === 1 ? 'hoja de reparación' : 'hojas de reparación'}
                      </span>
                      <div className="action-buttons">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => openEdit(cliente)}
                        >
                          <Icon name="pencil" size={14} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => askDelete(cliente)}
                        >
                          <Icon name="trash" size={14} />
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}

      {formOpen ? (
        <Modal
          title={editing ? 'Editar cliente' : 'Nuevo cliente'}
          onClose={() => setFormOpen(false)}
        >
          <ClientForm
            cliente={editing}
            prefill={prefill}
            onClose={() => setFormOpen(false)}
            onSaved={handleSaved}
          />
        </Modal>
      ) : null}

      {toDelete ? (
        <ConfirmDialog
          title="Eliminar cliente"
          confirmLabel="Eliminar"
          danger
          onConfirm={confirmDelete}
          onClose={() => setToDelete(null)}
        >
          <p>
            ¿Seguro que quieres eliminar a <strong>{toDelete.nombre}</strong> y su vehículo{' '}
            <span className="plate plate-sm">{toDelete.matricula}</span>?
          </p>
          <p className="hint">Esta acción no se puede deshacer.</p>
        </ConfirmDialog>
      ) : null}

      {blocked ? (
        <Modal title="No se puede eliminar" onClose={() => setBlocked(null)}>
          <p>
            <strong>{blocked.cliente.nombre}</strong> tiene {blocked.count}{' '}
            {blocked.count === 1 ? 'hoja de reparación asociada' : 'hojas de reparación asociadas'}.
            Elimina primero esas hojas desde el historial.
          </p>
          <ModalActions>
            <button type="button" className="btn btn-ghost" onClick={() => setBlocked(null)}>
              Entendido
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/reparaciones')}
            >
              Ver reparaciones
            </button>
          </ModalActions>
        </Modal>
      ) : null}
    </div>
  )
}
