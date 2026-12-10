# Event Ticket Booking System — Design

Date: 2026-12-10
Author: Prajwal Chaudhari (with Claude Code as AI pair)
Deadline: 13 Dec 2026, 10:00 PM IST

## 1. Intent and why

Ticketly lets people find upcoming events (concerts, conferences, sports,
theatre), book tickets and cancel if their plans change, while organisers
(admins) publish events and manage capacity.

What matters most to the people using it:
- **Attendees** must be able to trust a booking: if the app says "booked",
  the seats are theirs, the price they saw is the price they pay, and they
  can cancel up to the moment the event starts.
- **Organisers** need the seat count to stay accurate under load: no
  overselling when many people book at once, and no silent loss of anyone's
  tickets.

The app is built as the Incubyte Software Craftsperson take-home kata, so it
is also meant to be small, readable and fully test-driven. Simplicity beats
cleverness: every design choice should be easy to explain and change.

## 2. Goals, non-goals, anti-goals

**Goals**
- Every endpoint, business rule and screen the brief asks for.
- Business rules driven by tests first, and every endpoint covered by an
  HTTP-level test.
- Correct seat counts under concurrent bookings and cancellations.
- A pleasant, responsive UI with clear error messages.
- Stretch, in order: CI on every push, then a live deployment.

**Non-goals**
- Payments, seat maps, emails, refresh tokens, password reset, pagination
  beyond what's needed, i18n.

**Anti-goals (a failure even if it works)**
- Overselling, or a booking that silently disappears.
- A "Something went wrong" 500 for input a user could reasonably send.
- Framework magic that hides how a request flows through the code.

## 3. Constraints (from the assessment)

This spec was reconciled line by line against the assessment PDF on
2026-12-10. Endpoint paths, body fields (`tickets`, `seats`) and business
rules are taken verbatim from it, and the spec is authoritative for planning.


- Backend: Node.js + TypeScript + Express. A real database: SQLite file via Prisma.
- Frontend: React SPA with HTML5, CSS3 and Tailwind.
- JWT token auth. Users can register and log in.
- A fresh git repo, with the first commit dated after the assessment was received.
- Every AI-assisted commit ends with two blank lines, then:
  `Co-authored-by: Claude Opus 5.5 <noreply@anthropic.com>`
- README must include: project explanation, local setup for backend and
  frontend, screenshots, a **"My AI Usage"** section (tools, how they were
  used, reflection) and a test report.
- `prompts/` at repo root holds every AI session, **exactly as exported,
  unedited**. Claude Code transcripts (`.jsonl` under
  `~/.claude/projects/C--Users-prajwal-Incubyte/`) are copied in verbatim.
  Only credentials, personal info and local paths may be redacted.
- Environment: Node 20, npm, git and gh are installed. No Docker, no Postgres.

## 4. Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| **A. Express + Prisma + SQLite, layered (routes → controllers → services → repositories)** | We design the structure ourselves, which is exactly what's being graded. Prisma gives typed queries and migrations. SQLite needs no install. | **Chosen** |
| B. NestJS + TypeORM | Structure for free, but heavy decorator magic and boilerplate to learn in 3 days. Prajwal would end up explaining the framework rather than their own design. | Rejected |
| C. Express + raw SQL (better-sqlite3/Knex) | Full transparency, but lots of hand-written mapping and migration plumbing that eats time from rules and UI. | Rejected |

Prajwal picked A, after choosing Node/TypeScript as their strongest stack.

## 5. Repository layout

Single repo, two apps:

```
/
├── backend/            Express + TS API
│   ├── prisma/         schema.prisma, migrations, seed.ts
│   ├── src/
│   │   ├── app.ts            builds the Express app (no listen) — used by tests
│   │   ├── server.ts         listens on PORT
│   │   ├── config.ts         env (JWT_SECRET, DATABASE_URL, PORT)
│   │   ├── domain/           errors, types, pure rule helpers
│   │   ├── services/         AuthService, EventService, BookingService
│   │   ├── repositories/     interfaces + Prisma implementations
│   │   ├── controllers/      thin HTTP adapters
│   │   ├── routes/           express routers
│   │   ├── middleware/       authenticate, requireAdmin, validate, errorHandler
│   │   └── validation/       zod schemas for request bodies/queries
│   └── tests/
│       ├── unit/             services tested with in-memory fake repositories
│       └── integration/      supertest against real SQLite test DB
├── frontend/           React + Vite + TS + Tailwind
├── prompts/            verbatim AI chat exports
├── docs/               this spec, plan, screenshots
└── README.md
```

## 6. Backend design

### 6.1 Layering and dependencies
- **Controllers** parse the request (already validated by zod middleware),
  call one service method and map the result to HTTP. No business logic.
- **Services** hold all business rules. They depend only on repository
  *interfaces* and a `Clock` interface (`now(): Date`), injected through the
  constructor. This keeps them pure and unit-testable (DIP), and lets tests pin "now".
- **Repositories**: interfaces (`UserRepository`, `EventRepository`,
  `BookingRepository`) with Prisma implementations, and in-memory fakes for unit tests.
- **Composition root** in `app.ts`: `createApp(deps)` wires real or test
  dependencies by hand. No DI container.
- **Errors**: domain error classes (`ValidationError` 400, `UnauthorizedError`
  401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409). One
  `errorHandler` middleware maps them to `{ "error": { "code", "message" } }`.

### 6.2 Data model (Prisma)
- **User**: id (uuid), name, email (unique, stored lowercased), passwordHash
  (bcrypt), role (`USER` | `ADMIN`), createdAt.
- **Event**: id (uuid), code (unique), name, venue, category (`CONCERT` |
  `CONFERENCE` | `SPORTS` | `THEATRE`), startsAt (DateTime, UTC), priceCents
  (int), seatsAvailable (int ≥ 0), createdAt, updatedAt.
- **Booking**: id (uuid), userId, eventId, tickets (int ≥ 1), totalPriceCents
  (int), bookedAt (DateTime), status (`CONFIRMED` | `CANCELLED`), cancelledAt (nullable).

Money is stored as integer cents (minor units) to avoid float errors. The API
exposes `price` as a decimal number (e.g. `49.99`) and converts at the edge.
*(Builder's call: currency is shown as ₹ in the UI.)*

### 6.3 Concurrency
Booking and cancelling run in a Prisma transaction. The seat decrement is a
conditional update (`seatsAvailable >= tickets`, then decrement), so two
simultaneous bookings can't oversell. Cancelling increments seats and flips
the status in the same transaction. An integration test covers parallel
booking requests.

### 6.4 Auth
- `POST /api/auth/register` takes `{ name, email, password }` (password ≥ 8
  chars). It always creates a `USER`, returns 201 `{ token, user }`, and 409 on a duplicate email.
- `POST /api/auth/login` takes `{ email, password }` and returns 200
  `{ token, user }`. It returns 401 with a generic message on bad credentials.
- JWT (HS256, 1-day expiry) payload: `{ sub: userId, role }`.
- **Admins**: registration never grants admin. An admin is created by the
  seed script (`npm run seed`, using `ADMIN_EMAIL`/`ADMIN_PASSWORD` from env,
  with documented defaults for local use). The seed also adds sample events.
- `authenticate` middleware: a missing or invalid token gives 401.
  `requireAdmin`: a non-admin gives 403.

### 6.5 Event endpoints (all require auth)
- `GET /api/events`: **upcoming** events (startsAt > now), sorted by startsAt ascending.
- `GET /api/events/search?name=&venue=&category=&from=&to=&minPrice=&maxPrice=`
  - all params optional and combined with AND
  - name and venue are case-insensitive substring matches
  - `from`/`to` are calendar dates (`YYYY-MM-DD`), inclusive, interpreted in
    IST (Asia/Kolkata): `from` = 00:00 IST, `to` = 23:59:59.999 IST.
    Full datetimes are rejected with 400. *(Builder's call: users are in India.)*
  - price bounds are in currency units
  - only upcoming events are returned unless `from` is given explicitly
  - invalid params give 400
- `POST /api/events` (admin): creates an event with all fields required and
  returns 201. A duplicate code gives 409 ("Event code 'X' already exists").
  Price ≥ 0, seats ≥ 0 integer, valid category, valid ISO datetime.
- `PUT /api/events/:id` (admin): **partial update** of code, name, venue,
  category, startsAt and price. A code clash with *another* event gives 409.
  An unknown id gives 404. `seatsAvailable` is **not** editable here; seats
  only change through add-seats, bookings and cancellations, so the seat
  count always matches its history.
- `DELETE /api/events/:id` (admin): 204. If the event has any **confirmed**
  bookings, it is rejected with 409 so users' tickets never vanish silently.
  Otherwise the event and its cancelled bookings are deleted.
- `POST /api/events/:id/add-seats` (admin): `{ seats }`, a whole number ≥ 1,
  else 400. Returns the updated event.

### 6.6 Booking endpoints (all require auth)
- `POST /api/events/:id/book` takes `{ tickets }`. The rules, each test-driven:
  1. tickets must be an integer ≥ 1, else 400 and seats unchanged
  2. the event must exist, else 404
  3. the event must not have started (startsAt > now), else 400 "Event has already started"
  4. tickets ≤ seatsAvailable, else 400 "Only N seats available" and seats unchanged
  5. on success: seats decrease by tickets, and a booking is stored with
     totalPrice = current price × tickets, bookedAt = now and status CONFIRMED.
     Returns 201 with the booking.
- `GET /api/bookings/me`: the caller's bookings, newest first, each embedding
  the event summary (name, code, venue, startsAt) plus a computed
  `cancellable` flag (CONFIRMED and event not started).
- `POST /api/bookings/:id/cancel`:
  - unknown id gives 404
  - not the owner gives 403
  - already cancelled gives 409
  - event already started gives 400
  - on success: status CANCELLED, cancelledAt = now, and seats += tickets.
    Returns 200 with the booking.

Admins can also book tickets like any user.

### 6.7 Testing strategy (backend)
- **Jest + ts-jest**. Unit tests for every service rule, using in-memory fake
  repositories and a fixed `Clock`.
- **Supertest** integration tests per endpoint against a dedicated SQLite
  file (`test.db`), reset before each test file via `prisma migrate reset`
  or table truncation. These cover auth, roles, validation, status codes and error bodies.
- Coverage via `jest --coverage`, with a target of ≥ 90% lines on
  `src/services` and `src/domain`. The HTML/text report goes in the README test report section.

## 7. Frontend design

- React 18 + Vite + TypeScript + Tailwind + React Router.
  - a thin `api` client (fetch wrapper) that adds the bearer token and
    surfaces `{ error.message }`
  - an `AuthContext` that keeps the token and user in localStorage and logs
    out on any 401
- **Pages and routes**
  - `/login` and `/register`: forms with inline validation and server error messages
  - `/` (protected): a dashboard grid of upcoming event cards (name,
    category badge, venue, date, price, seats left) and a search/filter bar
    (name, venue, category, date range, price range) that calls `/events/search`
  - each event card has a **Book** button that opens a dialog with a ticket
    quantity stepper (1..seatsAvailable) and a live total. It is disabled,
    with a "Sold out" or "Started" label, when seats = 0 or the event has started.
  - `/bookings` (protected): My Bookings list with status pills and a
    **Cancel** button only when `cancellable` is true. It asks for
    confirmation before cancelling.
  - `/admin` (admin only):
    - an events table with create and edit forms in a modal
    - delete with confirmation, showing the server's 409 message when the
      event has bookings
    - an add-seats action
- **Look**: clean card-based layout with one accent colour and responsive
  grid down to mobile. Loading, empty and error states on every list, plus toast notifications.
- **Tests**: Vitest + React Testing Library for key behaviour: Book
  disabled states, booking dialog total and limits, Cancel visibility,
  admin-only route guard, and login form errors. The API is mocked at the
  fetch level.

## 8. Process

- **TDD**: for each backend rule, commit the failing test (`test: …`), then
  the passing code (`feat: …`), then a refactor when one is warranted
  (`refactor: …`). Conventional-commit prefixes throughout.
- **Commits** are small and frequent, and every AI-assisted one carries the
  co-author trailer (section 3).
- **Order of work**:
  1. backend scaffold + test harness
  2. auth
  3. events CRUD + unique code
  4. search
  5. booking rules
  6. cancellation
  7. frontend scaffold + auth pages
  8. dashboard + search + booking
  9. my bookings
  10. admin UI
  11. README, screenshots, test report, `prompts/`
  12. stretch: GitHub Actions CI (lint + test both apps)
  13. stretch: deployment (Render/Railway for the API, Vercel for the
      frontend; switch the Prisma provider to Neon Postgres for the deployed build only)
- **Prajwal's role**: Prajwal reviews each step, reruns tests and asks "why"
  before moving on. The chat log will show them steering decisions. They should
  be able to redo any part by hand in an interview.

## 9. Left to the builder

- Exact component breakdown, Tailwind palette and icons.
- Lint/format config (ESLint + Prettier, standard rules).
- Test-DB reset mechanism details.
- Seed data contents.
- Whether to submit as a public GitHub repo or a git bundle. Default: public
  GitHub repo, decided by Prajwal at submission time.
