import jwt from 'jsonwebtoken';
import request from 'supertest';
import { buildTestApp, prisma, resetDb, tokenFor } from '../support/testApp';

const app = buildTestApp();
const newUser = { name: 'Asha', email: 'asha@example.com', password: 'secret123' };

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('POST /api/auth/register', () => {
  it('creates a user and returns a token without exposing the password hash', async () => {
    const res = await request(app).post('/api/auth/register').send(newUser);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({ id: expect.any(String), name: 'Asha', email: 'asha@example.com', role: 'USER' });
  });

  it('ignores an attempt to register as an admin', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...newUser, role: 'ADMIN' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('USER');
  });

  it.each([
    ['a short password', { ...newUser, password: 'short' }],
    ['an invalid email', { ...newUser, email: 'not-an-email' }],
    ['a missing name', { email: newUser.email, password: newUser.password }],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toEqual(expect.any(String));
  });

  it('gives exactly one 201 and one 409 when the same email registers twice at once', async () => {
    const results = await Promise.all([
      request(app).post('/api/auth/register').send(newUser),
      request(app).post('/api/auth/register').send(newUser),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(newUser);

    const res = await request(app).post('/api/auth/register').send(newUser);

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({ code: 'CONFLICT', message: 'An account with this email already exists' });
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token for valid credentials', async () => {
    await request(app).post('/api/auth/register').send(newUser);

    const res = await request(app).post('/api/auth/login').send({ email: newUser.email, password: newUser.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('asha@example.com');
  });

  it('rejects bad credentials with 401', async () => {
    await request(app).post('/api/auth/register').send(newUser);

    const res = await request(app).post('/api/auth/login').send({ email: newUser.email, password: 'wrong-pass' });

    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({ code: 'UNAUTHORIZED', message: 'Invalid email or password' });
  });
});

describe('protected routes', () => {
  const protectedPath = '/api/bookings/me';

  it('accept a valid token', async () => {
    const { token } = await tokenFor('USER');

    const res = await request(app).get(protectedPath).set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
  });

  it('reject a request with no token', async () => {
    const res = await request(app).get(protectedPath);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('reject a malformed token', async () => {
    const res = await request(app).get(protectedPath).set('Authorization', 'Bearer not-a-jwt');
    expect(res.status).toBe(401);
  });

  it('reject a token signed with another secret', async () => {
    const { userId } = await tokenFor('USER');
    const forged = jwt.sign({ role: 'ADMIN' }, 'some-other-secret', { subject: userId });

    const res = await request(app).get(protectedPath).set('Authorization', `Bearer ${forged}`);

    expect(res.status).toBe(401);
  });

  it('reject an expired token', async () => {
    const { userId } = await tokenFor('USER');
    const expired = jwt.sign({ role: 'USER' }, process.env.JWT_SECRET!, { subject: userId, expiresIn: -1 });

    const res = await request(app).get(protectedPath).set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
  });

  it('reject a token for a user who no longer exists', async () => {
    const { token, userId } = await tokenFor('USER');
    await prisma.user.delete({ where: { id: userId } });

    const res = await request(app).get(protectedPath).set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
  });
});
