# 🎟️ Ticketly: Event Ticket Booking System

A full-stack event ticket booking app built test-first for the Incubyte Software Craftsperson
assessment. Users register, browse and search upcoming events, book tickets and cancel their
bookings. Admins create, edit and delete events and add seats.

| | |
|---|---|
| **Backend** | Node 20 · TypeScript · Express 5 · Prisma 6 · SQLite · zod · JWT · bcrypt |
| **Frontend** | React 19 · Vite · Tailwind CSS 4 · React Router 7 |
| **Tests** | Jest + supertest (148 tests) · Vitest + React Testing Library (34 tests) |
| **CI** | GitHub Actions: build, lint, test and coverage for both apps on every push |

![Events dashboard](docs/screenshots/01-dashboard.jpg)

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

**Prerequisites:** Node.js 20.19 or newer and npm. Nothing else; the database is a SQLite file.

### 1. Backend (http://localhost:4000)

```bash
cd backend
npm install
cp .env.example .env          # then set JWT_SECRET to a long random string
npx prisma migrate dev        # creates prisma/dev.db and the Prisma client
npm run seed                  # admin account + 8 sample events
npm run dev
```

The seed creates an admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env` (defaults:
`admin@example.com` / `admin12345`, for local use only). Everyone who signs up through the app is a
regular user; there is deliberately no way to register as an admin.

### 2. Frontend (http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

The frontend calls `http://localhost:4000` by default; set `VITE_API_URL` to point it elsewhere.

### 3. Tests

```bash
cd backend  && npm test               # or npm run test:coverage
cd frontend && npm test               # or npx vitest run --coverage
```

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
  run the real app against a real SQLite file.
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
| Backend: unit (services, domain) + integration (HTTP + SQLite) | **148** | **98%** overall · 100% services · 100% domain |
| Frontend: components and pages | **34** | **88%** (every source file counted) |

📄 **Latest verification and coverage summary:** [docs/test-report.md](docs/test-report.md)

---

## Screenshots

| | |
|---|---|
| **Browse and search events.** Sold-out and started events can't be booked. | **Choose tickets.** The total updates live. |
| ![Dashboard](docs/screenshots/01-dashboard.jpg) | ![Booking dialog](docs/screenshots/02-booking-dialog.jpg) |
| **My bookings.** Cancel while the event hasn't started. | **Admin.** Create, edit, add seats, delete. |
| ![My bookings](docs/screenshots/03-my-bookings.jpg) | ![Admin](docs/screenshots/04-admin.jpg) |

---

## Design decisions

The full design and the plan it was built from are in
[`docs/superpowers/specs`](docs/superpowers/specs/2026-12-10-event-ticket-booking-design.md) and
[`docs/superpowers/plans`](docs/superpowers/plans/2026-12-10-event-ticket-booking.md).

- **Express with hand-built layers, not NestJS.** The structure is the point of this exercise, so it's
  explicit rather than hidden behind decorators. `container.ts` is the whole dependency graph in 30 lines.
- **SQLite via Prisma.** It's a real database that needs no installation for a reviewer to run.
  Integration tests use their own `test.db`, rebuilt from migrations on every run.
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
  the check, the test setup now deletes the throwaway `test.db` and runs the non-destructive
  `migrate deploy`.
- **An empty file in a commit.** One commit accidentally contained an emptied file, caused by a
  Windows text-encoding error during an automated edit. It was caught, undone locally before anything
  was pushed, and redone properly. It's visible in the chat log.
- **A wrong first draft of a test.** One test booked as one user but read another user's bookings.
  It was rewritten before it was ever run.

### Reflection

AI helped turn the requirements into a design, implementation steps, tests, and documentation. The development record also shows why generated code needed verification: database test isolation, cancellation races, and numeric limits required investigation and follow-up fixes. Later review identified booking-history retention and time-dependent UI behavior that the original tests missed.

This workflow reinforced the value of running tests and reviewing actual behavior rather than treating generated code or coverage numbers as sufficient evidence. The repository records both test-first work and tests added afterward so that the development process can be assessed accurately.

### Chat history

The full, unedited Claude Code session history is in [`prompts/`](prompts/), exported as the
`.jsonl` files the tool saves: the main session plus the design-review sub-agent.
