import { useEffect, useState } from 'react'
import fondoWeb from '../../Imagenes/FondoWeb.jpeg'
import RepairForm from '../components/RepairForm'
import { Icon } from '../components/icons'
import { useToast } from '../components/Toast'
import { useData } from '../context/DataContext'
import { formatDateLong, formatKm, formatMoney } from '../lib/format'
import { downloadRepairPDF } from '../lib/pdf'
import { navigate } from '../lib/router'

export default function HomePage({ params }) {
  const { addReparacion, clientes } = useData()
  const toast = useToast()
  const [initialClienteId, setInitialClienteId] = useState(() => params.get('cliente') || '')
  const [saved, setSaved] = useState(null)
  const [formKey, setFormKey] = useState(0)
  const [pdfBusy, setPdfBusy] = useState(false)

  // Si venimos de crear un cliente, seleccionamos ese cliente y limpiamos la URL.
  useEffect(() => {
    if (params.get('cliente')) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}#/`,
      )
    }
    // Solo se ejecuta al montar la página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSaved = (data) => {
    const reparacion = addReparacion(data)
    setSaved(reparacion)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const downloadSavedPDF = async () => {
    if (!saved) return
    setPdfBusy(true)
    try {
      await downloadRepairPDF({
        reparacion: saved,
        cliente: clientes.find((cliente) => cliente.id === saved.clienteId) || null,
      })
      toast('PDF de la hoja descargado')
    } catch {
      toast('No se pudo generar el PDF. Inténtalo de nuevo.', 'error')
    } finally {
      setPdfBusy(false)
    }
  }

  const nuevaHoja = () => {
    setSaved(null)
    setInitialClienteId('')
    setFormKey((previous) => previous + 1)
    if (window.location.hash && window.location.hash !== '#/') {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}#/`,
      )
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="home-page" style={{ '--fondo-web': `url(${fondoWeb})` }}>
      <section className="home-hero">
        <div className="home-hero-inner">
          <p className="eyebrow">
            <span className="eyebrow-line" />
            RP Workshop · Taller
          </p>
          <h1>Hoja de reparación</h1>
          <p className="hero-sub">Registra el trabajo del día y guárdalo en el historial.</p>
        </div>
      </section>

      <div className="home-body">
        {saved ? (
          <div className="card success-card">
            <div className="success-icon">
              <Icon name="check" size={30} strokeWidth={2.5} />
            </div>
            <p className="eyebrow center">Guardado</p>
            <h2>Hoja de reparación guardada</h2>
            <p className="success-sub">
              {saved.clienteNombre} · <span className="plate plate-sm">{saved.matricula}</span>
            </p>

            <div className="success-summary">
              <div>
                <span>Fecha</span>
                <strong>{formatDateLong(saved.fecha)}</strong>
              </div>
              <div>
                <span>Kilómetros</span>
                <strong>{formatKm(saved.kilometros)}</strong>
              </div>
              <div>
                <span>Materiales</span>
                <strong>{saved.materiales.length}</strong>
              </div>
              <div>
                <span>Total</span>
                <strong className="red">{formatMoney(saved.total)}</strong>
              </div>
            </div>

            <div className="success-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={downloadSavedPDF}
                disabled={pdfBusy}
                aria-busy={pdfBusy}
              >
                <Icon name="download" size={17} />
                {pdfBusy ? 'Generando PDF…' : 'Descargar PDF'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={nuevaHoja}>
                <Icon name="plus" size={17} />
                Nueva hoja
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => navigate('/reparaciones')}
              >
                <Icon name="clipboard" size={17} />
                Ver historial
              </button>
            </div>
          </div>
        ) : (
          <RepairForm
            key={formKey}
            initialClienteId={initialClienteId}
            onSaved={handleSaved}
          />
        )}
      </div>
    </div>
  )
}
