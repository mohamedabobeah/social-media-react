import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IoMdClose } from 'react-icons/io'

type ModalProps = {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  /** Tailwind max-width class for the panel, e.g. "max-w-md" */
  widthClass?: string
}

/**
 * Shared base modal: dark overlay + centered panel.
 * Closes with the X button, the Escape key, or a click on the overlay.
 */
export default function Modal({
  open,
  onClose,
  title,
  children,
  widthClass = 'max-w-md',
}: ModalProps) {
  useEffect(() => {
    if (!open) return

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${widthClass} max-h-[90vh] overflow-y-auto rounded-2xl border-2 border-indigo-600 bg-white p-6 shadow-2xl animate-pop-in`}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          {title ? (
            <h2 className="text-xl font-bold text-indigo-600">{title}</h2>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 transition-all duration-300 hover:rotate-90 hover:bg-slate-100 hover:text-indigo-600"
          >
            <IoMdClose className="size-5" />
          </button>
        </div>

        {children}
      </div>
    </div>,
    document.body
  )
}
