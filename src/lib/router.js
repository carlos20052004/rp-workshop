import { useEffect, useState } from 'react'

function currentHash() {
  return window.location.hash || '#/'
}

export function useHashRoute() {
  const [hash, setHash] = useState(currentHash)

  useEffect(() => {
    const onHashChange = () => setHash(currentHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const raw = hash.replace(/^#/, '') || '/'
  const [pathname, query = ''] = raw.split('?')
  let path = pathname.replace(/\/+$/, '')
  if (!path) path = '/'

  return { path, params: new URLSearchParams(query) }
}

export function navigate(to) {
  const normalized = to.startsWith('#') ? to : `#${to.startsWith('/') ? '' : '/'}${to}`
  if (window.location.hash === normalized) return
  window.location.hash = normalized
}
