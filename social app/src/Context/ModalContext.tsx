import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle, FaTrashAlt } from 'react-icons/fa'
import Modal from '../Components/Modal/Modal'

type MessageType = 'success' | 'error' | 'info'

type MessageOptions = {
  title?: string
  message: string
  type?: MessageType
  buttonText?: string
}

type ConfirmOptions = {
  title?: string
  message: string
  confirmText?: string
  cancelText?: string
  /** red confirm button (for delete actions) */
  danger?: boolean
}

type ModalState =
  | ({ kind: 'message' } & MessageOptions)
  | ({ kind: 'confirm' } & ConfirmOptions)
  | null

interface ModalContextType {
  /** Shows a message popup. The promise resolves when the user closes it. */
  showMessage: (options: MessageOptions) => Promise<void>
  /** Shows a yes/no popup. Resolves to true (confirmed) or false (cancelled). */
  confirm: (options: ConfirmOptions) => Promise<boolean>
}

const ModalContext = createContext<ModalContextType | undefined>(undefined)

// eslint-disable-next-line react-refresh/only-export-components
export function useModal() {
  const ctx = useContext(ModalContext)
  if (!ctx) throw new Error('useModal must be used inside <ModalProvider>')
  return ctx
}

const messageStyles: Record<MessageType, { icon: typeof FaCheckCircle; color: string; title: string }> = {
  success: { icon: FaCheckCircle, color: 'text-green-500', title: 'Success' },
  error: { icon: FaExclamationCircle, color: 'text-red-500', title: 'Something went wrong' },
  info: { icon: FaInfoCircle, color: 'text-indigo-500', title: 'Notice' },
}

export default function ModalProvider({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState<ModalState>(null)
  const resolver = useRef<((value: boolean) => void) | null>(null)

  const close = useCallback((result: boolean) => {
    resolver.current?.(result)
    resolver.current = null
    setModal(null)
  }, [])

  const showMessage = useCallback((options: MessageOptions) => {
    return new Promise<void>((resolve) => {
      resolver.current = () => resolve()
      setModal({ kind: 'message', ...options })
    })
  }, [])

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
      setModal({ kind: 'confirm', ...options })
    })
  }, [])

  return (
    <ModalContext.Provider value={{ showMessage, confirm }}>
      {children}

      <Modal open={modal !== null} onClose={() => close(false)} widthClass="max-w-sm">
        {modal?.kind === 'message' && (() => {
          const style = messageStyles[modal.type ?? 'info']
          const Icon = style.icon
          return (
            <div className="flex flex-col items-center gap-3 text-center">
              <Icon className={`size-14 ${style.color}`} />
              <h3 className="text-xl font-bold text-slate-800">{modal.title ?? style.title}</h3>
              <p className="text-slate-500">{modal.message}</p>
              <button
                type="button"
                onClick={() => close(true)}
                className="mt-2 w-full cursor-pointer rounded-full bg-indigo-600 px-6 py-2.5 font-bold text-white shadow-lg transition-all duration-300 hover:scale-105 hover:bg-indigo-700 active:scale-95"
              >
                {modal.buttonText ?? 'OK'}
              </button>
            </div>
          )
        })()}

        {modal?.kind === 'confirm' && (
          <div className="flex flex-col items-center gap-3 text-center">
            <FaTrashAlt className={`size-12 ${modal.danger ? 'text-red-500' : 'text-indigo-500'}`} />
            <h3 className="text-xl font-bold text-slate-800">{modal.title ?? 'Are you sure?'}</h3>
            <p className="text-slate-500">{modal.message}</p>

            <div className="mt-2 flex w-full gap-3">
              <button
                type="button"
                onClick={() => close(false)}
                className="flex-1 cursor-pointer rounded-full bg-slate-100 px-4 py-2.5 font-bold text-slate-600 transition-all duration-300 hover:bg-slate-200 active:scale-95"
              >
                {modal.cancelText ?? 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => close(true)}
                className={`flex-1 cursor-pointer rounded-full px-4 py-2.5 font-bold text-white shadow-lg transition-all duration-300 hover:scale-105 active:scale-95 ${
                  modal.danger ? 'bg-red-500 hover:bg-red-600' : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {modal.confirmText ?? 'Confirm'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </ModalContext.Provider>
  )
}
