import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client'
import type { EventInput, EventUpdate } from '../api/events'
import { CATEGORIES, type Category, type Event } from '../api/types'
import { CATEGORY_LABELS, fromIstInputValue, toIstInputValue } from '../format'
import { Modal } from './Modal'
import { Button, ErrorBanner, SelectField, TextField } from './ui'

interface Props {
  /** When given, the form edits this event; otherwise it creates a new one. */
  event?: Event
  onSubmit(values: EventInput | EventUpdate): Promise<void>
  onClose(): void
}

interface FormValues {
  code: string
  name: string
  venue: string
  category: Category | ''
  startsAt: string
  price: string
  seatsAvailable: string
}

function initialValues(event?: Event): FormValues {
  if (!event) return { code: '', name: '', venue: '', category: '', startsAt: '', price: '', seatsAvailable: '' }
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toIstInputValue(event.startsAt),
    price: String(event.price),
    seatsAvailable: String(event.seatsAvailable),
  }
}

export function EventFormModal({ event, onSubmit, onClose }: Props) {
  const editing = event !== undefined
  const [values, setValues] = useState(() => initialValues(event))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const set = (key: keyof FormValues) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: e.target.value }))

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    // Seats are only set when creating; afterwards they change through "Add seats" and bookings.
    const required = editing ? Object.entries(values).filter(([key]) => key !== 'seatsAvailable') : Object.entries(values)
    if (required.some(([, value]) => value.trim() === '')) {
      setError('Please fill in every field')
      return
    }

    const details = {
      code: values.code.trim(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category as Category,
      startsAt: fromIstInputValue(values.startsAt),
      price: Number(values.price),
    }
    const original = initialValues(event)
    const changes: EventUpdate = Object.fromEntries(
      Object.entries(details).filter(([key]) => values[key as keyof FormValues] !== original[key as keyof FormValues]),
    )
    if (editing && Object.keys(changes).length === 0) {
      setError('Change at least one field')
      return
    }
    setError(null)
    setSaving(true)
    try {
      await onSubmit(editing ? changes : { ...details, seatsAvailable: Number(values.seatsAvailable) })
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal title={editing ? `Edit ${event.name}` : 'New event'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <ErrorBanner message={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Event code" placeholder="e.g. ROCK24" value={values.code} onChange={set('code')} />
          <SelectField label="Category" value={values.category} onChange={set('category')}>
            <option value="">Choose…</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </SelectField>
        </div>
        <TextField label="Name" value={values.name} onChange={set('name')} />
        <TextField label="Venue" value={values.venue} onChange={set('venue')} />
        <TextField label="Date and time (IST)" type="datetime-local" value={values.startsAt} onChange={set('startsAt')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Ticket price (₹)" type="number" min="0" step="0.01" value={values.price} onChange={set('price')} />
          {!editing && <TextField label="Seats" type="number" min="0" step="1" value={values.seatsAvailable} onChange={set('seatsAvailable')} />}
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
