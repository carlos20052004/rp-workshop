import { useEffect } from 'react'
import Header from './components/Header'
import { ToastProvider } from './components/Toast'
import { DataProvider } from './context/DataContext'
import { useHashRoute } from './lib/router'
import ClientesPage from './pages/ClientesPage'
import CopiasPage from './pages/CopiasPage'
import HomePage from './pages/HomePage'
import ReparacionesPage from './pages/ReparacionesPage'

function Shell() {
  const { path, params } = useHashRoute()
  const paramKey = params.toString()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path, paramKey])

  return (
    <div className="app">
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Saltar al contenido
      </a>

      <Header path={path} />

      <main
        id="main"
        className={`app-main${path === '/' ? ' app-main-home' : ''}`}
        tabIndex={-1}
      >
        {path === '/clientes' ? (
          <ClientesPage params={params} />
        ) : path === '/reparaciones' ? (
          <ReparacionesPage params={params} />
        ) : path === '/copias' ? (
          <CopiasPage />
        ) : (
          <HomePage params={params} />
        )}
      </main>

      {path === '/' ? null : (
        <footer className="app-footer">
          <span>RP Workshop · Taller</span>
          <span>Datos guardados en este dispositivo</span>
        </footer>
      )}
    </div>
  )
}

export default function App() {
  return (
    <DataProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </DataProvider>
  )
}
