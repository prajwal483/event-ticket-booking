# 🎟️ Ticketly: Event Ticket Booking System

A full-stack event ticket booking app built test-first for the Incubyte Software Craftsperson
assessment. Users register, browse and search upcoming events, book tickets and cancel their
bookings. Admins create, edit and delete events and add seats.

[Live demo](https://event-ticket-booking-sigma-two.vercel.app) · [API health](https://event-ticket-booking-api-two.vercel.app/api/health)

| | |
|---|---|
| **Backend** | Node 20 · TypeScript · Express 5 · Prisma 6 · PostgreSQL · zod · JWT · bcrypt |
| **Frontend** | React 19 · Vite · Tailwind CSS 4 · React Router 7 |
| **Tests** | Jest + supertest (154 tests) · Vitest + React Testing Library (34 tests) |
| **CI** | GitHub Actions: build, lint, test and coverage for both apps on every push |

![Events dashboard](docs/screenshots/after-hours-dashboard.jpg)

---

## Contents

- [Running it locally](#running-it-locally)
- [How it works](#how-it-works)
- [API](#api)
- [Business rules](#business-rules)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [Design decisions](#design-decisions)
- [My AI Usage](#my-ai-usage)

---

## Running it locally

**Prerequisites:** Node.js 20.19+ and npm, plus Docker Compose or PostgreSQL 15+.

```bash
git clone https://github.com/prajwal483/event-ticket-booking.git
cd event-ticket-booking
# Creates PostgreSQL development and test databases on localhost:5432.
docker compose up -d --wait
```

If using PostgreSQL directly, create separate databases named `ticketly` and `ticketly_test`, and set your local connection credentials accordingly. The Compose example credentials are for local development only. Keep the database volume when restarting; `docker compose down -v` deletes that local PostgreSQL data.

### 1. Backend (http://localhost:4000)

From the repository root:

```bash
cd backend
npm ci
cp .env.example .env
# Edit .env: set a long random JWT_SECRET and your database credentials.
npm run db:generate
npm run db:migrate
npm run seed
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp` if needed. `DATABASE_URL` is the application connection and `DIRECT_URL` is the migration connection. They can be identical for local PostgreSQL. The seed creates eight sample events (including one past event) and the admin defined by `ADMIN_EMAIL` / `ADMIN_PASSWORD` (local defaults: `admin@example.com` / `admin12345`). Registration always creates regular users.

### 2. Frontend (http://localhost:5173)

Open a **second terminal at the repository root**:

```bash
cd frontend
npm ci
npm run dev
```

The API URL defaults to `http://localhost:4000`. For a different backend, copy `frontend/.env.example` to `frontend/.env`, set `VITE_API_URL`, and restart Vite. Set backend `CORS_ORIGIN` to the frontend's exact origin.

### 3. Tests

Run these in separate terminals, each starting at the repository root:

```bash
cd backend
npm test
# Optional: npm run test:coverage, npm run test:unit (no database needed)
```

```bash
cd frontend
npm test
# Optional: npm run test:coverage
```

Integration tests use `.env.test`, not the development `.env`. For a different local test port or password, supply `TEST_DATABASE_URL` (PowerShell: `$env:TEST_DATABASE_URL='postgresql://postgres:postgres@127.0.0.1:55432/ticketly_test'`). Tests refuse remote database hosts and database names that do not end in `_test` before applying migrations or clearing tables. Suites run serially because they share test tables.

### 4. Free deployment

See [Neon + Vercel deployment](docs/deployment.md). Deployment requires your hosting accounts and private environment variables; this repository contains the configuration, not credentials.

---

## How it works

```
backend/src
├── routes/         URL → middleware chain → controller        (HTTP wiring only)
├── middleware/     authenticate · requireAdmin · validate (zod) · errorHandler
├── controllers/    read the request, call ONE service method, present the result
├── services/       ALL business rules: AuthService, EventService, BookingService
├── repositories/   interfaces (types.ts) + Prisma implementations
├── domain/         errors, types, money (cents), IST date helpers, Clock
├── presenters.ts   domain record → JSON (cents → ₹, Date → ISO, no password hashes)
├── container.ts    builds every dependency by hand (the composition root)
└── app.ts          createApp(deps): the Express app, without listening (used by tests)
```

- **Services depend on interfaces, not Prisma.** `BookingService` receives an `EventRepository`,
  a `BookingRepository` and a `Clock` through its constructor. Unit tests pass in-memory fakes and a
  fixed clock, so every business rule is tested in milliseconds with no database. Integration tests
  run the real app against a real PostgreSQL database.
- **Numbers always fit.** Prices are capped at ₹1 lakh, seats at 100,000 per event and a single
  booking at ₹2 crore, so a typo gets a clear 400 instead of overflowing the database's integers.
- **Seats can never oversell.** Booking runs one conditional `UPDATE … WHERE seatsAvailable >= tickets`
  inside a transaction, so two people racing for the last seat can't both win. A test fires 10
  simultaneous requests at 5 seats and checks that exactly 5 succeed. Cancelling is guarded the same
  way, so a double-clicked Cancel can't return seats twice. Deleting an event checks for bookings
  inside the same `DELETE`, and duplicate emails/codes that race past the service check still get a 409.
- **Money is stored in whole paise** (`priceCents`, `totalPriceCents`), so ₹19.99 × 3 is exactly ₹59.97.
  The API speaks decimal rupees and rejects prices with more than two decimals.
- **Errors have one shape:** `{ "error": { "code": "CONFLICT", "message": "Event code 'ROCK24' already exists" } }`.
  Services throw typed domain errors, and a single middleware maps them to 400/401/403/404/409.

```
frontend/src
├── api/            fetch client (adds the token, turns errors into ApiError) + one module per resource
├── auth/           AuthProvider: token + user in localStorage; any 401 logs you out
├── components/     EventCard, BookingDialog, SearchBar, EventFormModal, ConfirmDialog, route guards…
└── pages/          Login, Register, Dashboard, My Bookings, Admin
```

---

## API

All endpoints except auth need `Authorization: Bearer <token>`. 🔒 = admin only.

| Method | Path | Body / query | Success |
|---|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password }` (password ≥ 8 chars) | 201 `{ token, user }` |
| POST | `/api/auth/login` | `{ email, password }` | 200 `{ token, user }` |
| GET | `/api/events` | | 200 upcoming events, soonest first |
| GET | `/api/events/search` | `name, venue, category, from, to, minPrice, maxPrice` (all optional) | 200 matching events |
| POST 🔒 | `/api/events` | `{ code, name, venue, category, startsAt, price, seatsAvailable }` | 201 event |
| PUT 🔒 | `/api/events/:id` | any of `code, name, venue, category, startsAt, price` | 200 event |
| DELETE 🔒 | `/api/events/:id` | | 204 |
| POST 🔒 | `/api/events/:id/add-seats` | `{ seats }` | 200 event |
| POST | `/api/events/:id/book` | `{ tickets }` | 201 booking |
| GET | `/api/bookings/me` | | 200 your bookings, newest first |
| POST | `/api/bookings/:id/cancel` | | 200 booking |

- **Categories:** `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`.
- **`startsAt`** is an ISO date-time with a timezone, e.g. `2026-12-20T19:30:00+05:30`.
- **Search filters:**
  - `from`/`to` are whole days (`YYYY-MM-DD`) in India time, and the end day is included.
  - Text matches are case-insensitive.
  - Without `from`, only upcoming events are returned.

---

## Business rules

Each rule below is pinned by a unit test in `backend/tests/unit` and an HTTP-level test in `backend/tests/integration`.

| Rule | Behaviour |
|---|---|
| Unique event code | Creating or updating to a code another event uses → **409** `Event code 'X' already exists`. An event may keep its own code. |
| Ticket count | Must be a whole number ≥ 1 (`"2"`, `2.5`, `0`, `-1` → **400**) and ≤ seats left (→ **400** `Only N seats available`). Seats never change on a rejected request. |
| No past events | Booking an event whose start time has passed → **400** `Event has already started`. |
| Events start in the future | Creating an event, or moving its date, to now or earlier → **400** `Event date must be in the future`. Other details of a started event can still be corrected. |
| Booking record | Stores user, event, tickets, total = price at booking time × tickets, booked-at time and status. Later price changes don't touch existing bookings. |
| Cancellation | Owner only (**403**), once (**409**), before the event starts (**400**). Marks the booking `CANCELLED` and returns its seats. |
| Seats | Set when an event is created, then changed only by add-seats, bookings and cancellations. `PUT` rejects `seatsAvailable` so the count always matches its history. |
| Deleting events | Refused with **409** while the event has any booking history, so nobody's tickets vanish silently. |
| Admins | Registration always creates a regular user; admins come from the seed script. The role is re-read from the database on every request. |

---

## Testing

The commit history follows **red → green → refactor**: each behaviour lands as a `test:` commit with
failing tests, then a `feat:` (or `fix:`) commit that makes them pass, plus `refactor:` commits where
the code needed tidying.

| Suite | Tests | Line coverage |
|---|---|---|
| Backend: unit (services, domain) + integration (HTTP + PostgreSQL) | **154** | **98%** overall · 100% services · 100% domain |
| Frontend: components and pages | **34** | **87%** (every source file counted) |

📄 **Latest verification and coverage summary:** [docs/test-report.md](docs/test-report.md)

---

## Screenshots

| | |
|---|---|
| **Browse and search events.** Sold-out and started events can't be booked. | **Choose tickets.** The total updates live. |
| ![Dashboard](docs/screenshots/after-hours-dashboard.jpg) | ![Booking dialog](docs/screenshots/after-hours-booking.jpg) |
| **My bookings.** Cancel while the event hasn't started. | **Admin.** Create, edit, add seats, delete. |
| ![My bookings](docs/screenshots/after-hours-bookings.jpg) | ![Admin](docs/screenshots/after-hours-admin.jpg) |

---

### Phone layouts

The After hours redesign uses responsive layouts, 44px controls, and 16px mobile form inputs. The admin table scrolls inside its own container on small screens. Browser checks covered 320px and 375px phones, the 701px tablet boundary, and 1440px desktop; phone booking and cancellation were exercised against the local API.

| Sign in on a phone | Booking on a phone |
| --- | --- |
| ![Phone login](docs/screenshots/after-hours-mobile-login.jpg) | ![Phone booking](docs/screenshots/after-hours-mobile-booking.jpg) |

## Design decisions

The full design and the plan it was built from are in
[`docs/superpowers/specs`](docs/superpowers/specs/2026-12-10-event-ticket-booking-design.md) and
[`docs/superpowers/plans`](docs/superpowers/plans/2026-12-10-event-ticket-booking.md).

- **Express with hand-built layers, not NestJS.** The structure is the point of this exercise, so it's
  explicit rather than hidden behind decorators. `container.ts` is the whole dependency graph in 30 lines.
- **PostgreSQL via Prisma.** Docker Compose provides local development and test databases.
  Integration tests use their own `ticketly_test` PostgreSQL database, with migrations applied before each run.
- **Rules live in services; atomicity lives in repositories.** Services decide *whether* a booking is
  allowed. The repository makes the seat change and the booking happen together or not at all.
- **IST everywhere a human sees a date.** The database stores UTC; search days and the admin form
  use India time.

---

## My AI Usage

### Tools

- **Claude Code** (Anthropic, model Claude Opus 5.5), run in the Claude desktop app's Code tab.
  Codex was also used to review requirements, inspect the implementation, and implement the final regression fixes.

### How I used it

- **Understanding the brief.** I gave Claude the three PDFs (assessment, job description, FAQ). It
  summarised the requirements and pointed out constraints that change *how* to work: the co-author
  trailer on every commit, the unedited `prompts/` history, and the fresh-repo rule.
- **Design, with me deciding.** Claude asked which stack I could defend live. I chose
  **Node/TypeScript**. It laid out three architectures (Express + Prisma, NestJS, Express + raw SQL)
  with trade-offs, and I picked **Express + Prisma + SQLite**. It then wrote a design doc. A second
  Claude agent reviewed the doc as a fresh builder would, to find gaps. I approved the design.
- **Planning.** Claude turned the design into a 12-task implementation plan, with exact test cases per
  task and a "Review Focus" list of risky inputs (concurrent bookings, `"2"` as a string, forged and
  expired tokens). I chose to have it build in one session rather than with a sub-agent per task.
- **Test-driven implementation.** Backend development largely followed failing-test-first commits followed by implementation. Some frontend page tests were added after the code; the commit messages identify those cases. Every AI-assisted commit carries
  `Co-authored-by: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Debugging.** Examples visible in the history and chat log:
  - Flaky 401s turned out to be test files running in parallel against one SQLite file.
  - The search tests caught impossible dates (`2030-13-45`) that would have returned a 500.
  - A double-cancel race was caught and fixed with its own failing test first.
- **Independent review.** A fresh Claude reviewer read the whole branch at the end. It found a real
  bug: one oversized price could overflow SQLite's 32-bit integers and break event listing for
  everyone. It also found two race conditions. Each was fixed test-first: failing test, then fix.
- **Manual testing.** Claude drove the running app in a browser: register, book (seats 120 → 117),
  cancel (seats restored), admin table. It took the screenshots in this README.

### Where the AI needed correcting or supervising

- **Prisma's AI-safety check.** Prisma refused to let the AI run `migrate reset`. Rather than bypass
  the check, the original SQLite test setup deleted the throwaway `test.db` and ran the non-destructive
  `migrate deploy`.
- **An empty file in a commit.** One commit accidentally contained an emptied file, caused by a
  Windows text-encoding error during an automated edit. It was caught, undone locally before anything
  was pushed, and redone properly. It's visible in the chat log.
- **A wrong first draft of a test.** One test booked as one user but read another user's bookings.
  It was rewritten before it was ever run.

### Reflection

AI helped turn the requirements into a design, implementation steps, tests, and documentation. The development record also shows why generated code needed verification: database test isolation, cancellation races, and numeric limits required investigation and follow-up fixes. Later review identified booking-history retention and time-dependent UI behavior that the original tests missed.

This workflow reinforced the value of running tests and reviewing actual behavior rather than treating generated code or coverage numbers as sufficient evidence. The repository records both test-first work and tests added afterward so that the development process can be assessed accurately.

### Visual redesign

Codex developed three visual studies; I selected After hours and approved the scope. It implemented the shared dark palette, category poster graphics, typography, responsive layouts, and updated screenshots. Existing booking and admin behavior was checked with the frontend suite and local browser interactions. The original Claude history describes the earlier implementation and remains unchanged.

### Chat history

The full, unedited Claude Code session history is in [`prompts/`](prompts/), exported as the
`.jsonl` files the tool saves: the main session plus the design-review sub-agent.

## Why we switched from SQLite to PostgreSQL

The original build used SQLite for simple local setup. We switched to PostgreSQL to prepare for free hosting: the free options we evaluated did not provide persistent filesystem storage for the local SQLite file. Vercel hosts the application and Neon provides persistent PostgreSQL within their free-plan limits. SQLite itself can be hosted on a server with persistent disk; the constraint was our chosen free hosting setup.

The migration preserves the API, integer money storage, transactional booking/cancellation, and case-insensitive search. Existing SQLite files are untouched; this setup initializes a fresh PostgreSQL database and seeds demo data, rather than automatically importing local users or bookings. The original SQLite SQL is retained in `docs/database/` for reference, outside the active PostgreSQL migration history. Earlier design documents and the unedited Claude transcripts describe the original SQLite build.
