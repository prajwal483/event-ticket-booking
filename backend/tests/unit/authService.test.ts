import { AuthService } from '../../src/services/authService';
import { PasswordHasher } from '../../src/auth/passwordHasher';
import { TokenService } from '../../src/auth/tokenService';
import { ConflictError, UnauthorizedError } from '../../src/domain/errors';
import { InMemoryUserRepository } from '../support/fakes';

// Simple, transparent stand-ins so these tests are about AuthService's rules only.
const hasher: PasswordHasher = {
  hash: async (password) => `hashed:${password}`,
  verify: async (password, hash) => hash === `hashed:${password}`,
};
const tokens: TokenService = {
  sign: ({ sub, role }) => `token-for:${sub}:${role}`,
  verify: () => {
    throw new Error('not used here');
  },
};

function setup() {
  const users = new InMemoryUserRepository();
  return { users, auth: new AuthService(users, hasher, tokens) };
}

const asha = { name: 'Asha', email: 'Asha@Example.com', password: 'secret123' };

describe('AuthService.register', () => {
  it('stores a lowercased email with the USER role and returns a token', async () => {
    const { auth, users } = setup();

    const { token, user } = await auth.register(asha);

    expect(user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'USER' });
    expect(users.users[0].passwordHash).toBe('hashed:secret123');
    expect(token).toBe(`token-for:${user.id}:USER`);
  });

  it('rejects an email that is already registered, ignoring case', async () => {
    const { auth } = setup();
    await auth.register(asha);

    await expect(auth.register({ ...asha, email: 'ASHA@example.com' })).rejects.toThrow(
      new ConflictError('An account with this email already exists'),
    );
  });
});

describe('AuthService.login', () => {
  it('returns a token for valid credentials, whatever the email case', async () => {
    const { auth } = setup();
    const { user } = await auth.register(asha);

    const result = await auth.login({ email: 'ASHA@EXAMPLE.COM', password: 'secret123' });

    expect(result.user.id).toBe(user.id);
    expect(result.token).toBe(`token-for:${user.id}:USER`);
  });

  it('gives the same error for an unknown email and a wrong password', async () => {
    const { auth } = setup();
    await auth.register(asha);
    const expected = new UnauthorizedError('Invalid email or password');

    await expect(auth.login({ email: 'nobody@example.com', password: 'secret123' })).rejects.toThrow(expected);
    await expect(auth.login({ email: asha.email, password: 'wrong-pass' })).rejects.toThrow(expected);
  });
});
