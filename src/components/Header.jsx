import logo from '../assets/logo-rp.png'
import { Icon } from './icons'

function navClass(active) {
  return `nav-link${active ? ' active' : ''}`
}

export default function Header({ path }) {
  const isHome = path === '/'

  return (
    <header className={`app-header${isHome ? ' app-header-home' : ''}`}>
      <div className="header-inner">
        <a className="brand" href="#/" aria-label="RP Workshop, ir al inicio">
          <img src={logo} alt="RP Workshop" />
        </a>

        {isHome ? null : (
          <nav className="main-nav" aria-label="Navegación principal">
            <a
              className={navClass(path === '/clientes')}
              href="#/clientes"
              aria-current={path === '/clientes' ? 'page' : undefined}
            >
              <Icon name="users" size={17} />
              <span>Clientes</span>
            </a>
            <a
              className={navClass(path === '/reparaciones')}
              href="#/reparaciones"
              aria-current={path === '/reparaciones' ? 'page' : undefined}
            >
              <Icon name="clipboard" size={17} />
              <span>Reparaciones</span>
            </a>
            <a
              className={navClass(path === '/copias')}
              href="#/copias"
              aria-current={path === '/copias' ? 'page' : undefined}
            >
              <Icon name="database" size={17} />
              <span>Copias</span>
            </a>
          </nav>
        )}
      </div>
    </header>
  )
}
