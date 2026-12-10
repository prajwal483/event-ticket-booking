import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { toQueryString } from '../api/searchQuery'
import { SearchBar } from './SearchBar'

describe('toQueryString', () => {
  it('keeps only the filters that were filled in', () => {
    expect(toQueryString({ name: ' rock ', venue: '', category: 'CONCERT', minPrice: '', maxPrice: '500' })).toBe(
      'name=rock&category=CONCERT&maxPrice=500',
    )
  })

  it('is empty when nothing is filled in', () => {
    expect(toQueryString({ name: '', category: '' })).toBe('')
  })
})

describe('SearchBar', () => {
  it('submits the filters the user entered', async () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} />)

    await userEvent.type(screen.getByLabelText('Name'), 'Rock')
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'CONCERT')
    await userEvent.type(screen.getByLabelText('From'), '2026-12-20')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(onSearch).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Rock', category: 'CONCERT', from: '2026-12-20' }))
  })

  it('clears every filter on reset', async () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} />)
    await userEvent.type(screen.getByLabelText('Name'), 'Rock')

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(onSearch).toHaveBeenLastCalledWith({})
  })
})
