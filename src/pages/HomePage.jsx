import { useEffect } from 'react'
import fondoWeb from '../../Imagenes/FondoWeb.jpeg'
import { Icon } from '../components/icons'
import { navigate } from '../lib/router'

export default function HomePage({ params }) {
  // Compatibilidad con enlaces antiguos que abrían una hoja con un cliente concreto.
  useEffect(() => {
    const cliente = params?.get('cliente')
    if (cliente) {
      navigate(`/reparaciones?cliente=${encodeURIComponent(cliente)}&crear=1`)
    }
  }, [params])

  return (
    <div className="landing" style={{ '--fondo-web': `url(${fondoWeb})` }}>
      <div className="landing-frame" aria-hidden="true" />

      <div className="landing-content">
        <div className="landing-intro">
          <p className="eyebrow center">
            <span className="eyebrow-line" />
            RP Workshop · Taller
            <span className="eyebrow-line" />
          </p>
          <h1>Tu taller de confianza</h1>
          <p className="landing-sub">
            Gestiona todo tu taller en un solo sitio.
          </p>
        </div>

        <nav className="landing-actions" aria-label="Accesos rápidos">
          <button
            type="button"
            className="landing-btn landing-btn-main"
            onClick={() => navigate('/reparaciones')}
          >
            <span className="landing-btn-icon">
              <Icon name="clipboard" size={22} />
            </span>
            <span className="landing-btn-text">
              <strong>Hojas de reparación</strong>
              {/* <small>Historial, búsqueda y nueva hoja</small> */}
            </span>
            {/* <Icon name="chevronDown" size={18} className="landing-chevron" /> */}
          </button>

          <div className="landing-duo">
            <button
              type="button"
              className="landing-btn landing-btn-small"
              onClick={() => navigate('/clientes')}
            >
              <span className="landing-btn-icon">
                <Icon name="users" size={19} />
              </span>
              <span className="landing-btn-text">
                <strong>Clientes</strong>
              </span>
            </button>

            <button
              type="button"
              className="landing-btn landing-btn-small"
              onClick={() => navigate('/copias')}
            >
              <span className="landing-btn-icon">
                <Icon name="database" size={19} />
              </span>
              <span className="landing-btn-text">
                <strong>Copias</strong>
              </span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  )
}
