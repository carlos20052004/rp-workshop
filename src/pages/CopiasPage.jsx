import { useRef, useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog'
import { Icon } from '../components/icons'
import { useToast } from '../components/Toast'
import { useData } from '../context/DataContext'
import {
  downloadClientes,
  downloadDB,
  downloadReparaciones,
  parseImportedDB,
} from '../lib/storage'

export default function CopiasPage() {
  const { db, clientes, reparaciones, replaceDB } = useData()
  const toast = useToast()
  const fileRef = useRef(null)
  const [pending, setPending] = useState(null)
  const [demoPending, setDemoPending] = useState(null)
  const [loadingDemo, setLoadingDemo] = useState(false)

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const imported = parseImportedDB(await file.text())
      setPending({ data: imported, name: file.name })
    } catch (error) {
      toast(error.message, 'error')
    }
  }

  const confirmImport = () => {
    if (!pending) return
    replaceDB(pending.data)
    toast('Copia de seguridad restaurada')
    setPending(null)
  }

  const loadDemo = async () => {
    setLoadingDemo(true)
    try {
      const response = await fetch('./datos-prueba.json', { cache: 'no-store' })
      if (!response.ok) throw new Error('No se pudieron cargar los datos de ejemplo.')
      setDemoPending(parseImportedDB(await response.text()))
    } catch (error) {
      toast(error.message || 'No se pudieron cargar los datos de ejemplo.', 'error')
    } finally {
      setLoadingDemo(false)
    }
  }

  const confirmDemo = () => {
    if (!demoPending) return
    replaceDB(demoPending)
    toast('Datos de ejemplo cargados')
    setDemoPending(null)
  }

  const downloadFull = () => {
    downloadDB(db)
    toast('Copia completa descargada')
  }

  const downloadOnlyClients = () => {
    downloadClientes(clientes)
    toast('Copia de clientes descargada')
  }

  const downloadOnlyRepairs = () => {
    downloadReparaciones(reparaciones)
    toast('Copia de reparaciones descargada')
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">
            <span className="eyebrow-line" />
            Seguridad
          </p>
          <h1>Copias</h1>
          <p className="page-sub">Descarga los datos del taller o restáuralos en otro dispositivo.</p>
        </div>
      </div>

      <section className="card backup-card copia-main">
        <div className="backup-head">
          <div className="backup-icon">
            <Icon name="database" size={20} />
          </div>
          <div>
            <h2>Copia completa</h2>
            <p>Clientes y reparaciones en un único archivo. Es la copia que sirve para restaurar.</p>
          </div>
        </div>

        <div className="copia-stats">
          <span>
            <Icon name="users" size={14} />
            <strong>{clientes.length}</strong> {clientes.length === 1 ? 'cliente' : 'clientes'}
          </span>
          <span>
            <Icon name="clipboard" size={14} />
            <strong>{reparaciones.length}</strong>{' '}
            {reparaciones.length === 1 ? 'reparación' : 'reparaciones'}
          </span>
        </div>

        <div className="backup-actions">
          <button type="button" className="btn btn-primary" onClick={downloadFull}>
            <Icon name="download" size={16} />
            Descargar copia
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => fileRef.current?.click()}
          >
            <Icon name="upload" size={16} />
            Restaurar copia
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={handleFile}
          />
        </div>

        <p className="hint">
          Descarga una copia de vez en cuando o antes de cambiar de móvil. Al restaurar se
          reemplazan todos los datos actuales de este dispositivo.
        </p>
      </section>

      <section className="card backup-card demo-card">
        <div className="backup-head">
          <div className="backup-icon">
            <Icon name="file" size={20} />
          </div>
          <div>
            <h2>Datos de ejemplo</h2>
            <p>
              6 clientes y 9 reparaciones con los tres estados, para probar la app completa.
              Reemplazan los datos actuales.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-block"
          onClick={loadDemo}
          disabled={loadingDemo}
          aria-busy={loadingDemo}
        >
          <Icon name="download" size={16} />
          {loadingDemo ? 'Cargando…' : 'Cargar datos de ejemplo'}
        </button>
      </section>

      <div className="copias-grid">
        <section className="card copia-card">
          <div className="copia-head">
            <span className="copia-icon">
              <Icon name="users" size={18} />
            </span>
            <div>
              <h2>Clientes</h2>
              <p>
                {clientes.length} {clientes.length === 1 ? 'ficha' : 'fichas'} de cliente
              </p>
            </div>
          </div>
          <p className="copia-desc">
            Descarga solo la lista de clientes y vehículos en JSON, por ejemplo para consultarla
            o pasarla a otro programa.
          </p>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-block"
            onClick={downloadOnlyClients}
            disabled={clientes.length === 0}
          >
            <Icon name="download" size={15} />
            Descargar clientes
          </button>
        </section>

        <section className="card copia-card">
          <div className="copia-head">
            <span className="copia-icon">
              <Icon name="clipboard" size={18} />
            </span>
            <div>
              <h2>Reparaciones</h2>
              <p>
                {reparaciones.length} {reparaciones.length === 1 ? 'hoja' : 'hojas'} registradas
              </p>
            </div>
          </div>
          <p className="copia-desc">
            Descarga solo el historial de reparaciones en JSON. Para restaurar en la app, usa la
            copia completa.
          </p>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-block"
            onClick={downloadOnlyRepairs}
            disabled={reparaciones.length === 0}
          >
            <Icon name="download" size={15} />
            Descargar reparaciones
          </button>
        </section>
      </div>

      <section className="card copia-info">
        <div className="copia-info-icon">
          <Icon name="alert" size={18} />
        </div>
        <div>
          <h2>Los datos viven en este dispositivo</h2>
          <p>
            No se sincronizan solos entre móviles. Si cambias de teléfono, borras los datos del
            navegador o quieres estar tranquilo, guarda la copia completa en un lugar seguro
            (nube, correo, ordenador...). Solo se puede restaurar la copia completa.
          </p>
        </div>
      </section>

      {demoPending ? (
        <ConfirmDialog
          title="Cargar datos de ejemplo"
          confirmLabel="Cargar datos"
          danger
          onConfirm={confirmDemo}
          onClose={() => setDemoPending(null)}
        >
          <p>Se van a cargar datos de prueba en este dispositivo:</p>
          <div className="import-summary">
            <span>
              <strong>{demoPending.clientes.length}</strong> clientes
            </span>
            <span>
              <strong>{demoPending.reparaciones.length}</strong> reparaciones
            </span>
          </div>
          <p className="hint">
            Se reemplazan todos los datos actuales. Descarga antes una copia si los necesitas.
          </p>
        </ConfirmDialog>
      ) : null}

      {pending ? (
        <ConfirmDialog
          title="Restaurar copia de seguridad"
          confirmLabel="Reemplazar datos"
          danger
          onConfirm={confirmImport}
          onClose={() => setPending(null)}
        >
          <p>
            Se van a reemplazar los datos actuales por los de <strong>{pending.name}</strong>.
          </p>
          <div className="import-summary">
            <span>
              <strong>{pending.data.clientes.length}</strong> clientes
            </span>
            <span>
              <strong>{pending.data.reparaciones.length}</strong> reparaciones
            </span>
          </div>
          <p className="hint">Esta acción no se puede deshacer.</p>
        </ConfirmDialog>
      ) : null}
    </div>
  )
}
