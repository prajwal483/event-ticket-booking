import request from 'supertest';
import { buildTestApp, prisma, resetDb, tokenFor } from '../support/testApp';

const app = buildTestApp();
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

let user: string;

beforeEach(async () => {
  await resetDb();
  user = (await tokenFor('USER')).token;
});
afterAll(() => prisma.$disconnect());

function createEvent(overrides: Partial<{ code: string; seatsAvailable: number; priceCents: number; startsAt: Date }> = {}) {
  return prisma.event.create({
    data: {
      code: 'ROCK24',
      name: 'Rock Night',
      venue: 'Pune Arena',
      category: 'CONCERT',
      startsAt: new Date('2030-01-10T14:30:00Z'),
      priceCents: 1999,
      seatsAvailable: 10,
      ...overrides,
    },
  });
}

async function seatsLeft(eventId: string) {
  return (await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;
}

describe('POST /api/events/:id/book', () => {
  it('books tickets, charges price x tickets and reduces seats', async () => {
    const event = await createEvent();

    const res = await request(app).post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ eventId: event.id, tickets: 3, totalPrice: 59.97, status: 'CONFIRMED', cancellable: true });
    expect(await seatsLeft(event.id)).toBe(7);
  });

  it.each([
    ['tickets sent as a string', { tickets: '2' }],
    ['fractional tickets', { tickets: 2.5 }],
    ['zero tickets', { tickets: 0 }],
    ['negative tickets', { tickets: -1 }],
    ['no tickets field', {}],
  ])('rejects %s with 400 and leaves seats unchanged', async (_label, body) => {
    const event = await createEvent();

    const res = await request(app).post(`/api/events/${event.id}/book`).set(auth(user)).send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('rejects more tickets than seats available', async () => {
    const event = await createEvent({ seatsAvailable: 2 });

    const res = await request(app).post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 3 });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Only 2 seats available');
    expect(await seatsLeft(event.id)).toBe(2);
  });

  it('rejects an event that has already started', async () => {
    const event = await createEvent({ startsAt: new Date('2020-01-01T00:00:00Z') });

    const res = await request(app).post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Event has already started');
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app).post('/api/events/missing/book').set(auth(user)).send({ tickets: 1 });
    expect(res.status).toBe(404);
  });

  it('requires a token', async () => {
    const event = await createEvent();
    expect((await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 })).status).toBe(401);
  });

  it('never oversells when many people book the last seats at once', async () => {
    const event = await createEvent({ seatsAvailable: 5 });

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app).post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 1 }),
      ),
    );

    const statuses = responses.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 201, 201, 201, 201, 400, 400, 400, 400, 400]);
    expect(await seatsLeft(event.id)).toBe(0);
    expect(await prisma.booking.count({ where: { eventId: event.id } })).toBe(5);
  });
});
