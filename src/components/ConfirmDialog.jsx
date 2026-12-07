import Modal, { ModalActions } from './Modal'

export default function ConfirmDialog({
  title,
  confirmLabel = 'Confirmar',
  onConfirm,
  onClose,
  danger = false,
  children,
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="confirm-body">{children}</div>
      <ModalActions>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancelar
        </button>
        <button
          type="button"
          className={`btn ${danger ? 'btn-danger-solid' : 'btn-primary'}`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </ModalActions>
    </Modal>
  )
}
