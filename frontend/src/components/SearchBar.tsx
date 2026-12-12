import { useState, type FormEvent } from 'react'
import { cleanFilters } from '../api/searchQuery'
import { CATEGORIES, type EventSearch } from '../api/types'
import { CATEGORY_LABELS } from '../format'
import { Button, SelectField, TextField } from './ui'

const EMPTY: Required<EventSearch> = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
}

export function SearchBar({
  onSearch,
}: {
  onSearch(filters: EventSearch): void
}) {
  const [filters, setFilters] = useState(EMPTY)
  const set = (key: keyof EventSearch) => (e: { target: { value: string } }) =>
    setFilters((f) => ({ ...f, [key]: e.target.value }))

  function submit(event: FormEvent) {
    event.preventDefault()
    onSearch(cleanFilters(filters))
  }

  function clear() {
    setFilters(EMPTY)
    onSearch({})
  }

  return (
    <form onSubmit={submit} className="search-form">
      <TextField
        label="Name"
        placeholder="e.g. Rock Night"
        value={filters.name}
        onChange={set('name')}
      />
      <TextField
        label="Venue"
        placeholder="e.g. Pune"
        value={filters.venue}
        onChange={set('venue')}
      />
      <SelectField
        label="Category"
        value={filters.category}
        onChange={set('category')}
      >
        <option value="">All categories</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {CATEGORY_LABELS[c]}
          </option>
        ))}
      </SelectField>
      <div className="grid grid-cols-2 gap-2">
        <TextField
          label="Min price (₹)"
          type="number"
          min="0"
          step="0.01"
          value={filters.minPrice}
          onChange={set('minPrice')}
        />
        <TextField
          label="Max price (₹)"
          type="number"
          min="0"
          step="0.01"
          value={filters.maxPrice}
          onChange={set('maxPrice')}
        />
      </div>
      <TextField
        label="From"
        type="date"
        value={filters.from}
        onChange={set('from')}
      />
      <TextField
        label="To"
        type="date"
        min={filters.from || undefined}
        value={filters.to}
        onChange={set('to')}
      />
      <div className="search-actions">
        <Button type="submit">Search</Button>
        <Button type="button" variant="ghost" onClick={clear}>
          Clear
        </Button>
      </div>
    </form>
  )
}
