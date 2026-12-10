import { useState } from 'react'
import { errorMessage } from '../api/client'
import { Modal } from './Modal'
import { Button, ErrorBanner } from './ui'

interface Props {
  title: string
  message: string
  confirmLabel: string
  onConfirm(): Promise<void>
  onClose(): void
}

/** "Are you sure?" step for destructive actions; shows the server's reason if the action fails. */
export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function confirm() {
    setError(null)
    setBusy(true)
    try {
      await onConfirm()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <p className="mb-4 text-sm text-slate-600">{message}</p>
      <ErrorBanner message={error} />
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Keep it
        </Button>
        <Button variant="danger" onClick={confirm} disabled={busy}>
          {busy ? 'Working…' : confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
