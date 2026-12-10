import request from 'supertest';
import { buildTestApp, prisma, resetDb, tokenFor } from '../support/testApp';

const app = buildTestApp();

const rockNight = {
  code: 'ROCK24',
  name: 'Rock Night',
  venue: 'Pune Arena',
  category: 'CONCERT',
  startsAt: '2030-01-10T14:30:00.000Z',
  price: 19.99,
  seatsAvailable: 100,
};

let admin: string;
let user: string;

beforeEach(async () => {
  await resetDb();
  admin = (await tokenFor('ADMIN')).token;
  user = (await tokenFor('USER')).token;
});
afterAll(() => prisma.$disconnect());

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

async function createEvent(overrides: Record<string, unknown> = {}) {
  const res = await request(app).post('/api/events').set(auth(admin)).send({ ...rockNight, ...overrides });
  expect(res.status).toBe(201);
  return res.body;
}

describe('GET /api/events', () => {
  it('lists upcoming events only', async () => {
    await createEvent();
    // A finished event can't be created through the API any more, so it goes straight into the database.
    await prisma.event.create({
      data: { code: 'OLD', name: 'Old Show', venue: 'Pune Arena', category: 'CONCERT', startsAt: new Date('2020-01-01T00:00:00Z'), priceCents: 1999, seatsAvailable: 10 },
    });

    const res = await request(app).get('/api/events').set(auth(user));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { id: expect.any(String), ...rockNight },
    ]);
  });

  it('requires a token', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
  });
});

describe('POST /api/events', () => {
  it('lets an admin create an event and echoes the price as a decimal', async () => {
    const res = await request(app).post('/api/events').set(auth(admin)).send(rockNight);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(String), ...rockNight });
  });

  it('forbids regular users', async () => {
    const res = await request(app).post('/api/events').set(auth(user)).send(rockNight);
    expect(res.status).toBe(403);
    expect(res.body.error).toEqual({ code: 'FORBIDDEN', message: 'Admin access required' });
  });

  it('rejects a duplicate code with a clear message', async () => {
    await createEvent();

    const res = await request(app).post('/api/events').set(auth(admin)).send(rockNight);

    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe("Event code 'ROCK24' already exists");
  });

  it.each([
    ['a price with three decimals', { price: 10.999 }],
    ['a negative price', { price: -1 }],
    ['fractional seats', { seatsAvailable: 2.5 }],
    ['an unknown category', { category: 'OPERA' }],
    ['an invalid date', { startsAt: 'next friday' }],
    ['an empty code', { code: '   ' }],
  ])('rejects %s with 400', async (_label, overrides) => {
    const res = await request(app).post('/api/events').set(auth(admin)).send({ ...rockNight, ...overrides });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an event dated in the past with a clear 400', async () => {
    const res = await request(app).post('/api/events').set(auth(admin)).send({ ...rockNight, startsAt: '2020-01-01T00:00:00.000Z' });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Event date must be in the future');
  });

  it('rejects a missing field with 400', async () => {
    const { name: _omitted, ...withoutName } = rockNight;
    const res = await request(app).post('/api/events').set(auth(admin)).send(withoutName);
    expect(res.status).toBe(400);
  });

  it.each([
    ['a price above the maximum (an extra-zeros typo)', { price: 30_000_000 }],
    ['an absurd price', { price: 1e300 }],
    ['more seats than the maximum', { seatsAvailable: 2_000_000_000 }],
  ])('rejects %s with 400 and keeps listing working', async (_label, overrides) => {
    const res = await request(app).post('/api/events').set(auth(admin)).send({ ...rockNight, ...overrides });

    expect(res.status).toBe(400);
    expect(await prisma.event.count()).toBe(0);
    expect((await request(app).get('/api/events').set(auth(user))).status).toBe(200);
  });
});

describe('PUT /api/events/:id', () => {
  it('updates details when the code is unchanged', async () => {
    const event = await createEvent();

    const res = await request(app).put(`/api/events/${event.id}`).set(auth(admin)).send({ code: 'ROCK24', price: 25 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ code: 'ROCK24', price: 25 });
  });

  it("rejects another event's code with 409", async () => {
    await createEvent({ code: 'TAKEN' });
    const event = await createEvent();

    const res = await request(app).put(`/api/events/${event.id}`).set(auth(admin)).send({ code: 'TAKEN' });

    expect(res.status).toBe(409);
  });

  it('does not allow seats to be edited directly', async () => {
    const event = await createEvent();

    const res = await request(app).put(`/api/events/${event.id}`).set(auth(admin)).send({ seatsAvailable: 5 });

    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app).put('/api/events/missing').set(auth(admin)).send({ name: 'x' });
    expect(res.status).toBe(404);
  });

  it('forbids regular users', async () => {
    const event = await createEvent();
    expect((await request(app).put(`/api/events/${event.id}`).set(auth(user)).send({ name: 'x' })).status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('deletes an event without bookings', async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set(auth(admin));

    expect(res.status).toBe(204);
    expect(await prisma.event.count()).toBe(0);
  });

  it('refuses when the event has confirmed bookings', async () => {
    const event = await createEvent();
    const { userId } = await tokenFor('USER');
    await prisma.booking.create({
      data: { userId, eventId: event.id, tickets: 1, totalPriceCents: 1999, bookedAt: new Date(), status: 'CONFIRMED' },
    });

    const res = await request(app).delete(`/api/events/${event.id}`).set(auth(admin));

    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('Cannot delete an event with confirmed bookings');
  });

  it('forbids regular users', async () => {
    const event = await createEvent();
    expect((await request(app).delete(`/api/events/${event.id}`).set(auth(user))).status).toBe(403);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats to the event', async () => {
    const event = await createEvent();

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(admin)).send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(150);
  });

  it('refuses to push the total past the seat maximum and leaves seats unchanged', async () => {
    const event = await createEvent({ seatsAvailable: 100 });

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(admin)).send({ seats: 99_950 });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('An event can have at most 100000 seats');
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(100);
  });

  it.each([[0], [-5], [1.5], ['10']])('rejects seats = %p with 400', async (seats) => {
    const event = await createEvent();
    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(admin)).send({ seats });
    expect(res.status).toBe(400);
  });

  it('forbids regular users', async () => {
    const event = await createEvent();
    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(user)).send({ seats: 5 });
    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app).post('/api/events/missing/add-seats').set(auth(admin)).send({ seats: 5 });
    expect(res.status).toBe(404);
  });
});

describe('GET /api/events/search', () => {
  it('filters by name and category together', async () => {
    await createEvent({ code: 'A', name: 'Rock Night', category: 'CONCERT' });
    await createEvent({ code: 'B', name: 'Rock Cricket Cup', category: 'SPORTS' });
    await createEvent({ code: 'C', name: 'Jazz Evening', category: 'CONCERT' });

    const res = await request(app).get('/api/events/search?name=rock&category=CONCERT').set(auth(user));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['A']);
  });

  it('filters by date and price range', async () => {
    await createEvent({ code: 'IN', startsAt: '2030-01-10T10:00:00.000Z', price: 30 });
    await createEvent({ code: 'TOO-LATE', startsAt: '2030-01-12T10:00:00.000Z', price: 30 });
    await createEvent({ code: 'TOO-DEAR', startsAt: '2030-01-10T10:00:00.000Z', price: 300 });

    const res = await request(app)
      .get('/api/events/search?from=2030-01-10&to=2030-01-11&minPrice=10&maxPrice=50')
      .set(auth(user));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['IN']);
  });

  it.each([
    ['a full date-time instead of a date', 'from=2030-01-10T10:00'],
    ['an impossible calendar date', 'from=2030-13-45'],
    ['a negative price', 'minPrice=-5'],
    ['a minimum above the maximum', 'minPrice=50&maxPrice=10'],
    ['a start date after the end date', 'from=2030-02-01&to=2030-01-01'],
    ['an unknown category', 'category=OPERA'],
    ['a non-numeric price', 'maxPrice=cheap'],
    ['an absurd price', 'maxPrice=1e300'],
  ])('rejects %s with 400', async (_label, query) => {
    const res = await request(app).get(`/api/events/search?${query}`).set(auth(user));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires a token', async () => {
    expect((await request(app).get('/api/events/search?name=rock')).status).toBe(401);
  });
});
