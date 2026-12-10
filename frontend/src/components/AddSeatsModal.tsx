import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client'
import type { Event } from '../api/types'
import { Modal } from './Modal'
import { Button, ErrorBanner, TextField } from './ui'

interface Props {
  event: Event
  onSubmit(seats: number): Promise<void>
  onClose(): void
}

export function AddSeatsModal({ event, onSubmit, onClose }: Props) {
  const [seats, setSeats] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const count = Number(seats)
    if (!Number.isInteger(count) || count < 1) {
      setError('Enter a whole number of at least 1')
      return
    }
    setError(null)
    setSaving(true)
    try {
      await onSubmit(count)
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal title={`Add seats · ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <p className="text-sm text-slate-500">Currently {event.seatsAvailable} seats available.</p>
        <ErrorBanner message={error} />
        <TextField label="Seats to add" type="number" min="1" step="1" value={seats} onChange={(e) => setSeats(e.target.value)} />
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Adding…' : 'Add seats'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
