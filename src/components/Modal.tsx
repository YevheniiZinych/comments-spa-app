import { useEffect, type ReactNode } from 'react'

export default function Modal({
  title,
  onClose,
  children,
  stacked = false,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  stacked?: boolean
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (stacked) event.stopImmediatePropagation()
      onClose()
    }

    document.addEventListener('keydown', onKey, stacked)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKey, stacked)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose, stacked])

  return (
    <div
      className={stacked ? 'modal-backdrop stacked' : 'modal-backdrop'}
      onClick={(event) => {
        event.stopPropagation()
        onClose()
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="modal-close" onClick={onClose}>
          Close
        </button>
        {children}
      </div>
    </div>
  )
}
