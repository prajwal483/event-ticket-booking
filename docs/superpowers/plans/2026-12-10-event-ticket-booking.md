# Event Ticket Booking System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A full-stack Event Ticket Booking System: an Express/TypeScript REST API with JWT auth and test-driven business rules, plus a React + Tailwind SPA, submitted as Prajwal's Incubyte take-home.

**Architecture:**
- **Backend:** routes → controllers → services → repositories. Services hold every business rule and depend only on interfaces (`*Repository`, `Clock`, `PasswordHasher`, `TokenService`). `createApp(deps)` wires dependencies by hand.
- **Atomicity:** seat changes for booking and cancelling happen atomically inside repository methods (a Prisma transaction with a conditional update).
- **Frontend:** a Vite React SPA talking to the API through a single fetch client.

**Tech Stack:**
- **Backend:** Node 20, TypeScript 5, Express 5, Prisma 6 + SQLite, zod 3, jsonwebtoken, bcryptjs, Jest 29 + ts-jest, supertest.
- **Frontend:** React 18, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), React Router 7, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-10-event-ticket-booking-design.md`

## Global Constraints

- **Every commit** is a small Conventional Commit (`test:`, `feat:`, `refactor:`, `chore:`, `docs:`, `ci:`). Its message body says what the AI did versus what Prajwal decided, then ends with two blank lines and exactly:
  `Co-authored-by: Claude Opus 5.5 <noreply@anthropic.com>`
- **TDD rhythm visible in history:** for every behaviour, commit the failing test (`test: …`) separately, *then* the implementation (`feat: …`). Add a `refactor:` commit when one is warranted.
- **Error response body:** `{ "error": { "code": string, "message": string } }`.
  - Codes: `VALIDATION_ERROR` 400, `UNAUTHORIZED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `CONFLICT` 409.
- **Money:**
  - stored as integer cents (`priceCents`, `totalPriceCents`)
  - the API exposes `price` and `totalPrice` as numbers with at most 2 decimals
  - input prices with more than 2 decimals give 400
- **Dates:**
  - stored in UTC; the API emits ISO strings
  - search `from`/`to` are `YYYY-MM-DD` in Asia/Kolkata (IST, UTC+05:30, no DST), inclusive
- **Categories:** `CONCERT | CONFERENCE | SPORTS | THEATRE`. **Roles:** `USER | ADMIN`. **Booking status:** `CONFIRMED | CANCELLED`.
  - SQLite has no enums, so these are Prisma `String` columns validated by zod and typed as TS unions.
- **JWT:** HS256, `expiresIn: '1d'`, payload `{ sub: userId, role }`, secret from `JWT_SECRET`.
- **Passwords:** bcryptjs, cost 10, minimum 8 characters.
- **No in-memory database for the app.** Unit tests may use in-memory *fake repositories*. Integration tests use a real SQLite file `backend/prisma/test.db`.
- **The repo root is `C:\Users\prajwal\Incubyte`.** It holds `backend/`, `frontend/`, `prompts/`, `docs/` and `README.md`.

## Review Focus

1. **Two users booking the last seats at the same moment** must never oversell. Owned by Task 7 (parallel-request integration test).
2. **Odd `tickets` values** (`"2"` as a string, `2.5`, `0`, `-1`, missing) give 400, and seats stay unchanged. Owned by Task 7.
3. **Expired, malformed or wrongly signed tokens, and tokens for a user who no longer exists,** give 401, not a 500. Owned by Task 3.
4. **An admin saving an event without changing its code** must not get a 409 from its own code. Owned by Task 5.
5. **Price arithmetic:** 19.99 × 3 gives exactly `59.97`, and price `10.999` is rejected with 400. Owned by Tasks 4 and 7.

---

## File Structure

```
backend/
  package.json, tsconfig.json, jest.config.ts, .env.example, .env.test
  prisma/schema.prisma, prisma/seed.ts
  src/
    app.ts                      createApp(deps): Express
    server.ts                   builds real deps, listens
    config.ts                   loadConfig(): Config
    container.ts                buildDependencies(prisma, config): AppDeps
    domain/errors.ts            AppError + 5 subclasses
    domain/types.ts             Role, Category, BookingStatus, UserRecord, EventRecord, BookingRecord
    domain/money.ts             toCents, fromCents
    domain/clock.ts             Clock, systemClock
    domain/istDateRange.ts      istDayStart, istDayEnd
    auth/passwordHasher.ts      PasswordHasher, BcryptPasswordHasher
    auth/tokenService.ts        TokenService, JwtTokenService
    repositories/types.ts       UserRepository, EventRepository, BookingRepository, EventSearchCriteria
    repositories/prisma/*.ts    PrismaUserRepository, PrismaEventRepository, PrismaBookingRepository
    services/authService.ts
    services/eventService.ts
    services/bookingService.ts
    validation/schemas.ts       zod schemas
    middleware/{authenticate,requireAdmin,validate,errorHandler}.ts
    controllers/{auth,event,booking}Controller.ts
    routes/{auth,event,booking}Routes.ts
    presenters.ts               presentUser, presentEvent, presentBooking (cents→decimal, Date→ISO)
  tests/
    support/fakes.ts            InMemoryUserRepository, InMemoryEventRepository, InMemoryBookingRepository, FixedClock
    support/testApp.ts          buildTestApp(), resetDb(), tokenFor(role)
    unit/*.test.ts
    integration/*.test.ts
frontend/
  src/api/client.ts             apiFetch<T>(path, options)
  src/api/{auth,events,bookings}.ts
  src/auth/AuthContext.tsx      AuthProvider, useAuth
  src/components/…              Layout, ProtectedRoute, AdminRoute, EventCard, SearchBar, BookingDialog, EventFormModal, Toast
  src/pages/{Login,Register,Dashboard,MyBookings,Admin}Page.tsx
  src/test/setup.ts
.github/workflows/ci.yml
README.md, prompts/
```

---

### Task 1: Backend scaffold, test harness, domain primitives

**Files:**
- Create: `backend/package.json`, `tsconfig.json`, `jest.config.ts`, `.gitignore` (root: `node_modules`, `*.db`, `.env`, `coverage`, `dist`)
- Create: `backend/src/domain/{errors,types,money,clock,istDateRange}.ts`
- Test: `backend/tests/unit/money.test.ts`, `backend/tests/unit/istDateRange.test.ts`

**Interfaces:**
- Produces:
  - **errors:** `class AppError extends Error { status: number; code: string }`, plus `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError` and `ConflictError`, each taking `(message: string)`.
  - **money:** `toCents(amount: number): number` (throws `ValidationError` when there are more than 2 decimals or the amount is negative) and `fromCents(cents: number): number`.
  - **clock:** `interface Clock { now(): Date }` and `systemClock: Clock`.
  - **IST dates:** `istDayStart(date: string): Date` and `istDayEnd(date: string): Date`. Both take `YYYY-MM-DD`.
  - **types:** `UserRecord { id, name, email, passwordHash, role: Role, createdAt }`, `EventRecord { id, code, name, venue, category: Category, startsAt: Date, priceCents, seatsAvailable, createdAt, updatedAt }` and `BookingRecord { id, userId, eventId, tickets, totalPriceCents, bookedAt: Date, status: BookingStatus, cancelledAt: Date | null }`.
- npm scripts:
  - `test`: `jest --runInBand`
  - `test:unit`: `jest tests/unit`
  - `test:coverage`: `jest --runInBand --coverage`
  - `dev`: `tsx watch src/server.ts`
  - `build`: `tsc`
  - `seed`: `tsx prisma/seed.ts`

- [ ] **Step 1:** In `backend/`, run `npm init -y`. Install dependencies: `express zod jsonwebtoken bcryptjs @prisma/client dotenv cors`. Install dev dependencies: `typescript tsx jest ts-jest @types/jest supertest @types/supertest @types/express @types/jsonwebtoken @types/bcryptjs @types/cors prisma`. Then `npx tsc --init` (strict, outDir `dist`, rootDir `.`) and a ts-jest `jest.config.ts` (testEnvironment `node`).
- [ ] **Step 2: Write failing tests**
  - `money.test.ts`:
    - `toCents(19.99) === 1999` and `toCents(0) === 0`
    - `toCents(10.999)` throws `ValidationError`, and so does `toCents(-1)`
    - `fromCents(5997) === 59.97`
    - `fromCents(toCents(19.99) * 3) === 59.97`
  - `istDateRange.test.ts`:
    - `istDayStart('2026-12-20').toISOString() === '2026-12-19T18:30:00.000Z'`
    - `istDayEnd('2026-12-20').toISOString() === '2026-12-20T18:29:59.999Z'`
- [ ] **Step 3:** Run `npm test`. Expected: FAIL, module not found. Commit `chore: scaffold backend with jest` (scaffold only), then commit `test: money and IST date helpers`.
- [ ] **Step 4:** Implement the domain files.
  - `toCents`: use `Math.round(amount * 100)`, and reject when `Math.abs(amount * 100 - rounded) > 1e-6`.
  - `istDayStart`: `new Date(date + 'T00:00:00.000+05:30')`. `istDayEnd` uses `T23:59:59.999+05:30`.
- [ ] **Step 5:** Run `npm test`. Expected: PASS. Commit `feat: money and IST date helpers`.

### Task 2: Prisma schema, repositories, test DB harness

**Files:**
- Create: `backend/prisma/schema.prisma`, `backend/.env.example`, `backend/.env.test`, `backend/src/repositories/types.ts`, `backend/src/repositories/prisma/{user,event,booking}Repository.ts`
- Create: `backend/tests/support/fakes.ts`, `backend/tests/support/testApp.ts` (only `resetDb` and a `prisma` client for now)
- Test: `backend/tests/integration/repositories.test.ts`

**Interfaces:**
- Produces, in `repositories/types.ts`:
  ```ts
  interface UserRepository {
    findByEmail(email: string): Promise<UserRecord | null>;
    findById(id: string): Promise<UserRecord | null>;
    create(data: { name: string; email: string; passwordHash: string; role: Role }): Promise<UserRecord>;
  }
  type NewEvent = Omit<EventRecord, 'id' | 'createdAt' | 'updatedAt'>;
  interface EventSearchCriteria { name?: string; venue?: string; category?: Category; from?: Date; to?: Date; minPriceCents?: number; maxPriceCents?: number }
  interface EventRepository {
    create(data: NewEvent): Promise<EventRecord>;
    findById(id: string): Promise<EventRecord | null>;
    findByCode(code: string): Promise<EventRecord | null>;
    update(id: string, data: Partial<Omit<NewEvent, 'seatsAvailable'>>): Promise<EventRecord>;
    delete(id: string): Promise<void>;                         // also deletes its (cancelled) bookings
    search(criteria: EventSearchCriteria): Promise<EventRecord[]>; // ordered by startsAt asc; from/to bound startsAt inclusive
    addSeats(id: string, seats: number): Promise<EventRecord>;
  }
  interface BookingRepository {
    /** Atomically decrements seats iff seatsAvailable >= tickets; returns null if not enough seats. */
    createWithSeatDecrement(data: { userId: string; eventId: string; tickets: number; totalPriceCents: number; bookedAt: Date }): Promise<BookingRecord | null>;
    findById(id: string): Promise<BookingRecord | null>;
    findByUserWithEvent(userId: string): Promise<Array<BookingRecord & { event: EventRecord }>>; // bookedAt desc
    /** Atomically sets CANCELLED + cancelledAt and returns tickets to the event. */
    cancelAndRestoreSeats(id: string, cancelledAt: Date): Promise<BookingRecord>;
    countConfirmedForEvent(eventId: string): Promise<number>;
  }
  ```
- `fakes.ts` implements all three interfaces with in-memory arrays (deterministic ids `u1`, `e1`, `b1`…) and `class FixedClock implements Clock { constructor(public current: Date) }`.
- `testApp.ts`: `prisma` (a client on `.env.test`) and `resetDb(): Promise<void>`, which deletes all bookings, then events, then users.

- [ ] **Step 1:** Write `schema.prisma`.
  - provider `sqlite`, url `env("DATABASE_URL")`
  - models `User`, `Event` and `Booking` exactly as in spec §6.2
  - `email @unique`, `code @unique`, and Booking relations to User and Event
- [ ] **Step 2:** Set up env files and the test DB.
  - `.env.example`: `DATABASE_URL="file:./dev.db"`, `JWT_SECRET=change-me`, `PORT=4000`, `ADMIN_EMAIL=admin@example.com`, `ADMIN_PASSWORD=admin12345`
  - `.env.test`: `DATABASE_URL="file:./test.db"`, `JWT_SECRET=test-secret`
  - Run `npx prisma migrate dev --name init`. Add a Jest `globalSetup` that runs `prisma migrate reset --force --skip-seed` with `.env.test` loaded.
- [ ] **Step 3: Write failing integration tests** in `repositories.test.ts` (with `beforeEach(resetDb)`):
  - `createWithSeatDecrement returns null and leaves seats unchanged when tickets > seats`
  - `createWithSeatDecrement decrements seats and stores CONFIRMED booking`
  - `cancelAndRestoreSeats restores seats and sets CANCELLED with cancelledAt`
  - `search matches name case-insensitively and bounds startsAt inclusively` (SQLite `contains` is case-insensitive for ASCII; assert `'rock'` finds `'Rock Night'`)
  - `delete removes event and its cancelled bookings`
- [ ] **Step 4:** Run `npm test -- repositories`. Expected: FAIL. Commit `test: repository behaviour against SQLite`.
- [ ] **Step 5:** Implement the three Prisma repositories and the fakes.
  - `createWithSeatDecrement`: inside `prisma.$transaction`, run `event.updateMany({ where: { id, seatsAvailable: { gte: tickets } }, data: { seatsAvailable: { decrement: tickets } } })`. If `count === 0`, return null. Otherwise create the booking.
- [ ] **Step 6:** Run `npm test`. Expected: PASS. Commit `feat: prisma schema and repositories`.

### Task 3: Auth service, JWT, auth middleware and endpoints

**Files:**
- Create: `src/auth/{passwordHasher,tokenService}.ts`, `src/services/authService.ts`, `src/validation/schemas.ts` (auth schemas), `src/middleware/{validate,errorHandler,authenticate,requireAdmin}.ts`, `src/controllers/authController.ts`, `src/routes/authRoutes.ts`, `src/presenters.ts` (`presentUser`), `src/app.ts`, `src/container.ts`, `src/config.ts`, `src/server.ts`
- Test: `tests/unit/authService.test.ts`, `tests/integration/auth.test.ts`

**Interfaces:**
- Produces:
  - `interface PasswordHasher { hash(p: string): Promise<string>; verify(p: string, hash: string): Promise<boolean> }`
  - `interface TokenService { sign(payload: { sub: string; role: Role }): string; verify(token: string): { sub: string; role: Role } }`. `verify` throws `UnauthorizedError`.
  - `class AuthService(users: UserRepository, hasher: PasswordHasher, tokens: TokenService)` with:
    - `register(input: { name: string; email: string; password: string }): Promise<{ token: string; user: UserRecord }>`
    - `login(input: { email: string; password: string }): Promise<{ token: string; user: UserRecord }>`
  - `type AppDeps = { authService; eventService; bookingService; tokens: TokenService; users: UserRepository }`
  - `createApp(deps: AppDeps): Express`
  - `validate(schema, source: 'body' | 'query')`. It replaces `req[source]` with the parsed value; for `query`, it stores the result on `res.locals.query` instead.
  - `authenticate` sets `res.locals.user = { id, role }`. `requireAdmin` throws `ForbiddenError('Admin access required')`.
  - `presentUser(u) → { id, name, email, role }`. It never includes `passwordHash`.
  - `testApp.ts` gains `buildTestApp(): { app, prisma }` and `tokenFor(role: Role): Promise<{ token; userId }>` (creates a user directly).

- [ ] **Step 1: Write failing unit tests** (`authService.test.ts`, using fakes and a stub hasher/tokens):
  - `register stores lowercased email with USER role and returns token`
  - `register rejects duplicate email ignoring case with ConflictError`
  - `login returns token for valid credentials`
  - `login rejects unknown email and wrong password with the same UnauthorizedError message 'Invalid email or password'`
- [ ] **Step 2:** Run the tests and expect FAIL. Commit `test: auth service rules`. Implement `AuthService`, `BcryptPasswordHasher` and `JwtTokenService`. Run and expect PASS. Commit `feat: auth service`.
- [ ] **Step 3: Write failing integration tests** (`auth.test.ts`):
  - `POST /api/auth/register → 201 { token, user }` with no `passwordHash` in the body
  - `register with short password / bad email → 400 VALIDATION_ERROR`
  - `register duplicate → 409 CONFLICT`
  - `POST /api/auth/login → 200`; bad credentials → 401
  - On a protected probe route `GET /api/bookings/me` (temporarily returns `[]`), each of these gives 401 UNAUTHORIZED:
    - no header
    - a malformed token
    - a token signed with another secret
    - an expired token (sign with `expiresIn: -1`)
    - a token whose user no longer exists
- [ ] **Step 4:** Run and expect FAIL. Commit `test: auth endpoints and token handling`. Then implement the middleware, controller, routes, `createApp`, `container` and `server`.
  - `authenticate` looks the user up via `users.findById` so deleted users get 401.
  - `errorHandler` maps `AppError` to its status and body, and maps unknown errors to 500 `INTERNAL_ERROR`.
  - Enable CORS for `http://localhost:5173`.
- [ ] **Step 5:** Run and expect PASS. Commit `feat: auth endpoints with JWT`.

### Task 4: Event creation, listing, update, delete, add-seats

**Files:**
- Create: `src/services/eventService.ts`, `src/controllers/eventController.ts`, `src/routes/eventRoutes.ts`
- Modify: `src/validation/schemas.ts`, `src/presenters.ts`, `src/container.ts`
- Test: `tests/unit/eventService.test.ts`, `tests/integration/events.test.ts`

**Interfaces:**
- Produces:
  - `type EventInput = { code: string; name: string; venue: string; category: Category; startsAt: Date; price: number; seatsAvailable: number }`
  - `class EventService(events: EventRepository, bookings: BookingRepository, clock: Clock)` with:
    - `create(input: EventInput): Promise<EventRecord>`
    - `update(id: string, input: Partial<Omit<EventInput, 'seatsAvailable'>>): Promise<EventRecord>`
    - `delete(id: string): Promise<void>`
    - `listUpcoming(): Promise<EventRecord[]>`
    - `search(q: SearchQuery): Promise<EventRecord[]>` (Task 6)
    - `addSeats(id: string, seats: number): Promise<EventRecord>`
  - `presentEvent(e) → { id, code, name, venue, category, startsAt: ISO, price: number, seatsAvailable }`
- Exact error messages:
  - `Event code 'X' already exists`
  - `Event not found`
  - `Cannot delete an event with confirmed bookings`
- Body schemas:
  - create: all fields required, `startsAt` an ISO datetime string, `price` ≥ 0, `seatsAvailable` an int ≥ 0, `code` trimmed and non-empty
  - update: the same fields, all optional, and `.strict()` so `seatsAvailable` is rejected with 400
  - add-seats: `{ seats: int ≥ 1 }`

- [ ] **Step 1: Write failing unit tests** (`eventService.test.ts`):
  - `create stores price as cents`
  - `create rejects duplicate code with ConflictError "Event code 'ROCK24' already exists"`
  - `update rejects code taken by another event`
  - `update keeps its own unchanged code without conflict` (Review Focus 4)
  - `update unknown id → NotFoundError`
  - `delete rejects when confirmed bookings exist`
  - `delete succeeds when only cancelled bookings exist`
  - `listUpcoming excludes events with startsAt <= now and orders by startsAt`
  - `addSeats adds to seatsAvailable`
  - `addSeats unknown id → NotFoundError`
- [ ] **Step 2:** Run and expect FAIL. Commit `test: event service rules`. Implement. Run and expect PASS. Commit `feat: event service`.
- [ ] **Step 3: Write failing integration tests** (`events.test.ts`):
  - `GET /api/events` → 200 with upcoming events only
  - `POST /api/events` as ADMIN → 201 with `price` echoed as a decimal; as USER → 403; with no token → 401
  - duplicate code → 409 with the exact message
  - `price: 10.999` → 400 (Review Focus 5)
  - `PUT` with an unchanged code → 200; with another event's code → 409; with `seatsAvailable` in the body → 400
  - `DELETE` → 204; with a confirmed booking → 409
  - `POST /:id/add-seats { seats: 50 }` → 200 with seats increased; `{ seats: 0 }` → 400; as USER → 403
- [ ] **Step 4:** Run and expect FAIL. Commit `test: event endpoints`. Implement the controller and routes. Run and expect PASS. Commit `feat: event endpoints`.

### Task 5: Event search

**Files:**
- Modify: `src/services/eventService.ts`, `src/validation/schemas.ts`, `src/routes/eventRoutes.ts` (register `/search` **before** `/:id`)
- Test: add to `tests/unit/eventService.test.ts` and `tests/integration/events.test.ts`

**Interfaces:**
- `type SearchQuery = { name?: string; venue?: string; category?: Category; from?: string /*YYYY-MM-DD*/; to?: string; minPrice?: number; maxPrice?: number }`
- `EventService.search(q)` converts `from`/`to` with `istDayStart`/`istDayEnd` and prices with `toCents`. When `from` is absent, it uses `clock.now()` as the lower bound.
- Query schema rules (anything else gives 400):
  - `from` and `to` match `/^\d{4}-\d{2}-\d{2}$/`
  - prices are coerced non-negative numbers
  - `minPrice ≤ maxPrice` and `from ≤ to`

- [ ] **Step 1: Write failing unit tests:**
  - `search with no criteria returns only upcoming`
  - `search combines name and category with AND`
  - `search from/to includes events at IST day boundaries`: an event at `2026-12-20T18:29:00Z` is in `to=2026-12-20`; one at `2026-12-20T18:31:00Z` is not
  - `search with explicit from includes past events`
  - `search by price range inclusive`
- [ ] **Step 2:** Run and expect FAIL. Commit `test: event search`. Implement. Run and expect PASS. Commit `feat: event search`.
- [ ] **Step 3: Write failing integration tests:**
  - `GET /api/events/search?name=rock&category=CONCERT` → 200, filtered
  - `?from=2026-12-20T10:00` → 400, `?minPrice=-5` → 400, `?minPrice=50&maxPrice=10` → 400
- [ ] **Step 4:** Run and expect FAIL. Commit `test: search endpoint`. Implement. Run and expect PASS. Commit `feat: search endpoint`.

### Task 6 is merged into Task 5; numbering continues at Task 7 so Review Focus references stay stable.

### Task 7: Booking tickets

**Files:**
- Create: `src/services/bookingService.ts`, `src/controllers/bookingController.ts`, `src/routes/bookingRoutes.ts`
- Modify: `src/presenters.ts`, `src/validation/schemas.ts`, `src/container.ts`
- Test: `tests/unit/bookingService.test.ts`, `tests/integration/bookings.test.ts`

**Interfaces:**
- Produces:
  - `class BookingService(events: EventRepository, bookings: BookingRepository, clock: Clock)` with:
    - `book(userId: string, eventId: string, tickets: number): Promise<BookingRecord>`
    - `listMine(userId: string): Promise<Array<BookingRecord & { event: EventRecord }>>` (Task 8)
    - `cancel(userId: string, bookingId: string): Promise<BookingRecord>` (Task 8)
  - `presentBooking(b, now) → { id, eventId, tickets, totalPrice: number, bookedAt: ISO, status, cancelledAt: ISO | null, cancellable: boolean, event?: { id, code, name, venue, startsAt } }`
- Rule order and exact messages:
  1. `Tickets must be a whole number of at least 1` (400)
  2. `Event not found` (404)
  3. `Event has already started` (400)
  4. `Only N seats available` (400). This is also returned when `createWithSeatDecrement` returns null, after re-reading the event for N.
- Body schema `{ tickets: z.number().int().min(1) }` with no coercion, so the string `"2"` gives 400.

- [ ] **Step 1: Write failing unit tests** (`bookingService.test.ts`):
  - `rejects 0, -1 and 2.5 tickets and leaves seats unchanged`
  - `rejects unknown event`
  - `rejects event whose startsAt <= now`
  - `rejects tickets > seats with 'Only 3 seats available' and seats unchanged`
  - `books exactly all remaining seats`
  - `stores total = current price × tickets`: price 19.99 with 3 tickets gives `totalPriceCents === 5997`
  - `stores bookedAt = clock.now() and CONFIRMED`
  - `later price change does not alter existing booking total`
- [ ] **Step 2:** Run and expect FAIL. Commit `test: booking rules`. Implement. Run and expect PASS. Commit `feat: booking service`.
- [ ] **Step 3: Write failing integration tests** (`bookings.test.ts`):
  - `POST /api/events/:id/book {tickets:2}` → 201, `totalPrice` correct, and `GET /api/events` shows seats reduced by 2
  - `{tickets:"2"}`, `{tickets:2.5}`, `{}` → 400, seats unchanged
  - a past event → 400; an unknown event → 404; no token → 401
  - concurrency: an event with 5 seats gets 10 parallel `{tickets:1}` requests via `Promise.all`. Exactly 5 return 201, 5 return 400, and final seats = 0.
- [ ] **Step 4:** Run and expect FAIL. Commit `test: booking endpoint incl. concurrency`. Implement. Run and expect PASS. Commit `feat: booking endpoint`.

### Task 8: My bookings and cancellation

**Files:**
- Modify: `src/services/bookingService.ts`, `src/controllers/bookingController.ts`, `src/routes/bookingRoutes.ts` (replace the probe route from Task 3)
- Test: add to `tests/unit/bookingService.test.ts` and `tests/integration/bookings.test.ts`

**Interfaces:** `cancel` error order and messages:
1. `Booking not found` (404)
2. `You can only cancel your own bookings` (403)
3. `Booking is already cancelled` (409)
4. `Event has already started` (400)

`cancellable = status === 'CONFIRMED' && event.startsAt > now`.

- [ ] **Step 1: Write failing unit tests:**
  - `cancel restores seats and marks CANCELLED with cancelledAt = now`
  - `cancel by another user → ForbiddenError`
  - `cancel twice → ConflictError and seats restored only once`
  - `cancel after event start → ValidationError`
  - `listMine returns only caller's bookings newest first`
- [ ] **Step 2:** Run and expect FAIL. Commit `test: cancellation rules`. Implement. Run and expect PASS. Commit `feat: cancellation`.
- [ ] **Step 3: Write failing integration tests:**
  - `GET /api/bookings/me` → 200 with an embedded event summary and `cancellable`
  - `POST /api/bookings/:id/cancel` as the owner → 200 and seats restored; as someone else → 403; repeated → 409; unknown → 404
- [ ] **Step 4:** Run and expect FAIL. Commit `test: bookings endpoints`. Implement. Run and expect PASS. Commit `feat: my bookings and cancel endpoints`.
- [ ] **Step 5: Seed and refactor pass.**
  - `prisma/seed.ts` upserts the admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD` and creates 8 sample events: mixed categories, one sold out, one in the past.
  - Look for duplication across controllers or services and make one `refactor:` commit if warranted.
  - Run `npm run test:coverage`. Expected: all green, and ≥ 90% lines on `src/services` and `src/domain`.

### Task 9: Frontend scaffold, API client, auth pages

**Files:**
- Create: `frontend/` via `npm create vite@latest frontend -- --template react-ts`. Add `tailwindcss @tailwindcss/vite react-router-dom` and dev dependencies `vitest @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom`.
- Create: `src/api/client.ts`, `src/api/auth.ts`, `src/auth/AuthContext.tsx`, `src/components/{Layout,ProtectedRoute,AdminRoute,Toast}.tsx`, `src/pages/{Login,Register}Page.tsx`, `src/test/setup.ts`
- Test: `src/pages/LoginPage.test.tsx`, `src/components/AdminRoute.test.tsx`

**Interfaces:**
- Produces:
  - `apiFetch<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T>`
    - prefixes `import.meta.env.VITE_API_URL ?? 'http://localhost:4000'`
    - adds `Authorization: Bearer <token>` from localStorage key `etb.token`
    - on a non-2xx response, throws `ApiError { status, code, message }` from the error body
    - on 401, dispatches `window` event `etb:unauthorized`
  - `useAuth(): { user: User | null; token: string | null; login(email, pw): Promise<void>; register(name, email, pw): Promise<void>; logout(): void }`
  - `User = { id, name, email, role: 'USER' | 'ADMIN' }`
  - Routes: `/login`, `/register`, `/` (Dashboard), `/bookings`, `/admin`

- [ ] **Step 1: Write failing tests:**
  - `LoginPage shows server error message on 401`, with `fetch` mocked to return `{error:{message:'Invalid email or password'}}`
  - `AdminRoute redirects a USER to /`
- [ ] **Step 2:** Run `npx vitest run` and expect FAIL. Commit `test: login errors and admin guard`. Implement. Run and expect PASS. Commit `feat: frontend auth and routing`.

### Task 10: Dashboard, search, booking dialog

**Files:**
- Create: `src/api/events.ts`, `src/api/bookings.ts`, `src/components/{EventCard,SearchBar,BookingDialog}.tsx`, `src/pages/DashboardPage.tsx`
- Test: `src/components/EventCard.test.tsx`, `src/components/BookingDialog.test.tsx`

**Interfaces:**
- `EventCard({ event, now, onBook })`. The Book button is disabled with label `Sold out` when `seatsAvailable === 0`, and with label `Started` when `startsAt <= now`.
- `BookingDialog({ event, onConfirm(tickets) })`. The quantity stepper is clamped to 1..seatsAvailable, and the total shows `₹` + `(price*tickets).toFixed(2)`.
- `SearchBar` emits `SearchQuery` with dates as `YYYY-MM-DD` from `<input type="date">`.

- [ ] **Step 1: Write failing tests:**
  - EventCard shows `Sold out` disabled, `Started` disabled, and an enabled `Book`
  - BookingDialog: the + button stops at seatsAvailable, and the total for 3 × 19.99 shows `₹59.97`
- [ ] **Step 2:** Run and expect FAIL. Commit `test: event card and booking dialog`. Implement, including a responsive grid plus loading, empty and error states. Run and expect PASS. Commit `feat: dashboard, search and booking`.

### Task 11: My Bookings and Admin pages

**Files:**
- Create: `src/pages/MyBookingsPage.tsx`, `src/pages/AdminPage.tsx`, `src/components/EventFormModal.tsx`
- Test: `src/pages/MyBookingsPage.test.tsx`, `src/components/EventFormModal.test.tsx`

- [ ] **Step 1: Write failing tests:**
  - MyBookings shows Cancel only on rows with `cancellable: true`
  - EventFormModal in edit mode has no seats field, and in create mode requires all fields
  - Admin delete shows the server's 409 message
- [ ] **Step 2:** Run and expect FAIL. Commit `test: my bookings and admin forms`. Implement: confirm dialogs before cancel and delete, an add-seats inline form, and toasts. Run and expect PASS. Commit `feat: my bookings and admin pages`.
- [ ] **Step 3:** Manual check with both apps running (`npm run dev` in each). Walk through these and capture screenshots into `docs/screenshots/`:
  - register → book → see the seats drop → cancel
  - admin create, edit, add seats and delete

### Task 12: README, test report, prompts, CI

**Files:**
- Create: `README.md`, `docs/test-report.md`, `.github/workflows/ci.yml`, `prompts/`

- [ ] **Step 1:** Write the README.
  - **Sections:**
    - overview
    - architecture diagram (text)
    - tech choices with the reasons from spec §4
    - setup for backend (`npm i`, `cp .env.example .env`, `npx prisma migrate dev`, `npm run seed`, `npm run dev`) and frontend (`npm i`, `npm run dev`)
    - API table
    - business rules
    - screenshots
    - test report link
    - **My AI Usage**
  - **My AI Usage** covers Claude Code: how it was used, what Prajwal decided, and reflection. **Prajwal writes the reflection in their own words.**
- [ ] **Step 2:** Produce the test report.
  - Run `npm run test:coverage` (backend) and `npx vitest run --coverage` (frontend).
  - Paste the summaries verbatim into `docs/test-report.md`.
- [ ] **Step 3:** Add `ci.yml`: on push and PR, set up Node 20, then run `npm ci` and `npm test` in `backend` (after `npx prisma generate`), and `npm ci`, `npx vitest run` and `npm run build` in `frontend`.
- [ ] **Step 4:** Copy the Claude Code transcripts into `prompts/` **unmodified**.
  - Source: every `*.jsonl` in `C:\Users\prajwal\.claude\projects\C--Users-prajwal-Incubyte\`, plus subagent transcripts if present.
  - Redact only secrets.
  - Do this as the **last** step before submission so the final session is included.
- [ ] **Step 5:** Commit each piece separately (`docs:`, `ci:`, `docs: add AI chat history`). Push to a new public GitHub repo with `gh repo create`, **only after Prajwal confirms**. Check CI is green.

### Task 13 (stretch): Deployment

- [ ] Only if Tasks 1–12 are done before 13 Dec midday.
  - Switch the Prisma provider to `postgresql` via a separate `schema.postgres.prisma` used only in deploy.
  - Hosting: Neon for the DB, Render for the API, Vercel for the frontend with `VITE_API_URL` set.
  - Add the live link to the README.
  - Creating these accounts is Prajwal's step.
