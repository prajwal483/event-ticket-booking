import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockFetch, renderAt } from '../test/utils'
import { LoginPage } from './LoginPage'

describe('LoginPage', () => {
  it("shows the server's message when the credentials are wrong", async () => {
    mockFetch({ status: 401, body: { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } } })
    renderAt('/login', <LoginPage />)

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com')
    await userEvent.type(screen.getByLabelText(/password/i), 'wrong-pass')
    await userEvent.click(screen.getByRole('button', { name: /log in/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
  })

  it('logs in and goes to the events page', async () => {
    const fetchSpy = mockFetch({
      body: { token: 'jwt', user: { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'USER' } },
    })
    renderAt('/login', <LoginPage />, { '/': <p>Events home</p> })

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com')
    await userEvent.type(screen.getByLabelText(/password/i), 'secret123')
    await userEvent.click(screen.getByRole('button', { name: /log in/i }))

    expect(await screen.findByText('Events home')).toBeInTheDocument()
    expect(localStorage.getItem('etb.token')).toBe('jwt')
    const [url, init] = fetchSpy.mock.calls[0]
    expect(String(url)).toMatch(/\/api\/auth\/login$/)
    expect(JSON.parse(String(init?.body))).toEqual({ email: 'asha@example.com', password: 'secret123' })
  })
})
