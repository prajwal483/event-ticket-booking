import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockFetch, renderAt } from '../test/utils'
import { RegisterPage } from './RegisterPage'

async function fillIn(password: string) {
  await userEvent.type(screen.getByLabelText('Name'), 'Asha Patel')
  await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com')
  await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
}

describe('RegisterPage', () => {
  it('catches a short password before calling the server', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    renderAt('/register', <RegisterPage />)

    await fillIn('short')

    expect(screen.getByRole('alert')).toHaveTextContent('Password must be at least 8 characters')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('creates the account and goes to the events page', async () => {
    mockFetch({ status: 201, body: { token: 'jwt', user: { id: 'u1', name: 'Asha Patel', email: 'asha@example.com', role: 'USER' } } })
    renderAt('/register', <RegisterPage />, { '/': <p>Events home</p> })

    await fillIn('secret123')

    expect(await screen.findByText('Events home')).toBeInTheDocument()
    expect(localStorage.getItem('etb.token')).toBe('jwt')
  })

  it("shows the server's message when the email is taken", async () => {
    mockFetch({ status: 409, body: { error: { code: 'CONFLICT', message: 'An account with this email already exists' } } })
    renderAt('/register', <RegisterPage />)

    await fillIn('secret123')

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists')
  })
})
