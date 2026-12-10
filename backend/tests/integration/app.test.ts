import request from 'supertest';
import { buildTestApp, prisma } from '../support/testApp';

const app = buildTestApp();

afterAll(() => prisma.$disconnect());

describe('app-wide behaviour', () => {
  it('reports health without authentication', async () => {
    const res = await request(app).get('/api/health');
    expect(res).toMatchObject({ status: 200, body: { status: 'ok' } });
  });

  it('answers unknown routes with a 404 in the standard error shape', async () => {
    const res = await request(app).get('/api/nope');

    expect(res.status).toBe(404);
    expect(res.body.error).toEqual({ code: 'NOT_FOUND', message: 'Route GET /api/nope not found' });
  });

  it('answers malformed JSON with a 400 instead of crashing', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({ code: 'VALIDATION_ERROR', message: 'Request body must be valid JSON' });
  });
});
