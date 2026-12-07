import { estadoLabel, normalizeEstado } from '../lib/estado'

export default function StatusBadge({ estado, className = '' }) {
  const value = normalizeEstado(estado)
  return (
    <span className={`status status-${value}${className ? ` ${className}` : ''}`}>
      <span className="status-dot" aria-hidden="true" />
      {estadoLabel(value)}
    </span>
  )
}
