import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react'

type Kind = 'success' | 'error'
interface Toast {
  id: number
  message: string
  kind: Kind
}

const ToastContext = createContext<(message: string, kind?: Kind) => void>(
  () => {},
)
const DISPLAY_MS = 4000

/** Short-lived notifications in the corner of the screen. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const show = useCallback((message: string, kind: Kind = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((all) => [...all, { id, message, kind }])
    setTimeout(
      () => setToasts((all) => all.filter((t) => t.id !== id)),
      DISPLAY_MS,
    )
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="toast-stack">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast ${t.kind === 'error' ? 'toast-error' : ''}`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
