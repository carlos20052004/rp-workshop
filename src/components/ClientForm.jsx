import { useEffect, useRef, useState } from 'react'
import { useData } from '../context/DataContext'
import { normalizePlate, plateKey } from '../lib/format'
import { Icon } from './icons'

export default function ClientForm({ cliente = null, prefill = {}, onClose, onSaved }) {
  const { clientes } = useData()
  const [form, setForm] = useState(() => ({
    nombre: cliente?.nombre ?? prefill.nombre ?? '',
    matricula: cliente?.matricula ?? prefill.matricula ?? '',
    telefono: cliente?.telefono ?? '',
    bastidor: cliente?.bastidor ?? '',
    codigoMotor: cliente?.codigoMotor ?? '',
    potencia: cliente?.potencia ?? '',
    kilometros: cliente?.kilometros !== null && cliente?.kilometros !== undefined ? String(cliente.kilometros) : '',
  }))
  const [errors, setErrors] = useState([])
  const alertRef = useRef(null)

  useEffect(() => {
    if (errors.length > 0) {
      alertRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [errors])

  const update = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const nombre = form.nombre.trim().replace(/\s+/g, ' ')
    const matricula = normalizePlate(form.matricula)
    const found = []
    let kilometros = null

    if (!nombre) found.push('El nombre del cliente es obligatorio.')
    if (!matricula) found.push('La matrícula del vehículo es obligatoria.')

    if (
      matricula &&
      clientes.some(
        (item) => item.id !== cliente?.id && plateKey(item.matricula) === plateKey(matricula),
      )
    ) {
      found.push(`Ya existe un cliente con la matrícula ${matricula}.`)
    }

    if (form.kilometros.trim() !== '') {
      kilometros = Number(form.kilometros)
      if (!Number.isFinite(kilometros) || kilometros < 0) {
        found.push('Los kilómetros deben ser un número válido.')
      } else {
        kilometros = Math.round(kilometros)
      }
    }

    if (found.length > 0) {
      setErrors(found)
      return
    }

    onSaved({
      nombre,
      matricula,
      telefono: form.telefono.trim(),
      bastidor: form.bastidor.trim().toUpperCase(),
      codigoMotor: form.codigoMotor.trim().toUpperCase(),
      potencia: form.potencia.trim(),
      kilometros,
    })
  }

  return (
    <form className="client-form" onSubmit={handleSubmit} noValidate>
      <p className="form-note">
        Los campos marcados con <span className="req">*</span> son obligatorios.
      </p>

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
        <label htmlFor="cliente-nombre">
          Nombre del cliente <span className="req">*</span>
        </label>
        <input
          id="cliente-nombre"
          className="input"
          type="text"
          autoComplete="off"
          autoFocus={!cliente}
          placeholder="Ej. Juan Pérez"
          value={form.nombre}
          onChange={(event) => update('nombre', event.target.value)}
        />
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="cliente-matricula">
            Matrícula <span className="req">*</span>
          </label>
          <input
            id="cliente-matricula"
            className="input plate-input"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={12}
            placeholder="Ej. 1234 ABC"
            value={form.matricula}
            onChange={(event) => update('matricula', event.target.value.toUpperCase())}
          />
        </div>

        <div className="field">
          <label htmlFor="cliente-telefono">Teléfono</label>
          <input
            id="cliente-telefono"
            className="input"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Ej. 600 123 456"
            value={form.telefono}
            onChange={(event) => update('telefono', event.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="cliente-bastidor">Número de bastidor (VIN)</label>
        <input
          id="cliente-bastidor"
          className="input mono"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={17}
          placeholder="Ej. WVWZZZ1KZAW123456"
          value={form.bastidor}
          onChange={(event) => update('bastidor', event.target.value.toUpperCase())}
        />
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="cliente-motor">Código de motor</label>
          <input
            id="cliente-motor"
            className="input"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="Ej. BKD"
            value={form.codigoMotor}
            onChange={(event) => update('codigoMotor', event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="cliente-potencia">Potencia</label>
          <input
            id="cliente-potencia"
            className="input"
            type="text"
            autoComplete="off"
            placeholder="Ej. 140 CV"
            value={form.potencia}
            onChange={(event) => update('potencia', event.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="cliente-km">Kilómetros actuales</label>
        <input
          id="cliente-km"
          className="input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="Ej. 185000"
          value={form.kilometros}
          onChange={(event) => update('kilometros', event.target.value.replace(/\D/g, ''))}
        />
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary">
          <Icon name="check" size={17} />
          {cliente ? 'Guardar cambios' : 'Crear cliente'}
        </button>
      </div>
    </form>
  )
}
