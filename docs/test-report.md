# Test Report

Generated on 2026-12-10 by running the commands below on a Windows 11 machine (Node 20).
Output is pasted as produced (colour codes removed).

## Backend: `cd backend && npm run test:coverage`

Unit tests cover the services and domain rules with in-memory fakes; integration tests drive the
real Express app with supertest against a real SQLite test database.

```text
> event-ticket-booking-backend@1.0.0 test:coverage
> jest --runInBand --coverage
PASS tests/integration/bookings.test.ts
PASS tests/integration/events.test.ts
PASS tests/integration/auth.test.ts
PASS tests/integration/repositories.test.ts
PASS tests/integration/app.test.ts
PASS tests/unit/authService.test.ts
PASS tests/unit/eventService.test.ts
PASS tests/unit/bookingService.test.ts
PASS tests/unit/istDateRange.test.ts
PASS tests/unit/money.test.ts
-------------------------|---------|----------|---------|---------|-------------------
File                     | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------------|---------|----------|---------|---------|-------------------
All files                |   98.44 |    92.85 |     100 |    98.6 |                   
 src                     |      98 |    72.72 |     100 |      98 |                   
  app.ts                 |     100 |      100 |     100 |     100 |                   
  config.ts              |   85.71 |       50 |     100 |   85.71 | 14                
  container.ts           |     100 |      100 |     100 |     100 |                   
  presenters.ts          |     100 |      100 |     100 |     100 |                   
 src/auth                |   94.44 |       80 |     100 |   94.44 |                   
  passwordHasher.ts      |     100 |      100 |     100 |     100 |                   
  tokenService.ts        |    92.3 |       80 |     100 |    92.3 | 34                
 src/controllers         |     100 |      100 |     100 |     100 |                   
  authController.ts      |     100 |      100 |     100 |     100 |                   
  bookingController.ts   |     100 |      100 |     100 |     100 |                   
  eventController.ts     |     100 |      100 |     100 |     100 |                   
 src/domain              |     100 |      100 |     100 |     100 |                   
  clock.ts               |     100 |      100 |     100 |     100 |                   
  errors.ts              |     100 |      100 |     100 |     100 |                   
  istDateRange.ts        |     100 |      100 |     100 |     100 |                   
  money.ts               |     100 |      100 |     100 |     100 |                   
  types.ts               |     100 |      100 |     100 |     100 |                   
 src/middleware          |   94.11 |    95.65 |     100 |   93.33 |                   
  authenticate.ts        |     100 |      100 |     100 |     100 |                   
  errorHandler.ts        |   83.33 |      100 |     100 |   78.57 | 15-16,23          
  requireAdmin.ts        |     100 |      100 |     100 |     100 |                   
  validate.ts            |     100 |       90 |     100 |     100 | 12                
 src/repositories/prisma |     100 |      100 |     100 |     100 |                   
  bookingRepository.ts   |     100 |      100 |     100 |     100 |                   
  eventRepository.ts     |     100 |      100 |     100 |     100 |                   
  mappers.ts             |     100 |      100 |     100 |     100 |                   
  userRepository.ts      |     100 |      100 |     100 |     100 |                   
 src/routes              |     100 |      100 |     100 |     100 |                   
  authRoutes.ts          |     100 |      100 |     100 |     100 |                   
  bookingRoutes.ts       |     100 |      100 |     100 |     100 |                   
  eventRoutes.ts         |     100 |      100 |     100 |     100 |                   
 src/services            |   98.94 |    96.96 |     100 |     100 |                   
  authService.ts         |     100 |      100 |     100 |     100 |                   
  bookingService.ts      |   97.43 |     92.3 |     100 |     100 | 58                
  eventService.ts        |     100 |      100 |     100 |     100 |                   
 src/validation          |     100 |     87.5 |     100 |     100 |                   
  schemas.ts             |     100 |     87.5 |     100 |     100 | 43                
-------------------------|---------|----------|---------|---------|-------------------
Test Suites: 10 passed, 10 total
Tests:       131 passed, 131 total
Snapshots:   0 total
Time:        10.456 s
Ran all test suites.
```

### Every backend test, by name: `npx jest --verbose`

```text
PASS tests/integration/bookings.test.ts
  POST /api/events/:id/book
    √ books tickets, charges price x tickets and reduces seats (155 ms)
    √ rejects tickets sent as a string with 400 and leaves seats unchanged (70 ms)
    √ rejects fractional tickets with 400 and leaves seats unchanged (51 ms)
    √ rejects zero tickets with 400 and leaves seats unchanged (55 ms)
    √ rejects negative tickets with 400 and leaves seats unchanged (51 ms)
    √ rejects no tickets field with 400 and leaves seats unchanged (48 ms)
    √ rejects more tickets than seats available (48 ms)
    √ rejects an event that has already started (46 ms)
    √ returns 404 for an unknown event (37 ms)
    √ requires a token (36 ms)
    √ never oversells when many people book the last seats at once (228 ms)
  GET /api/bookings/me
    √ lists only the caller's bookings, newest first, with event details and cancellable (116 ms)
    √ marks bookings for events that have started as not cancellable (73 ms)
  POST /api/bookings/:id/cancel
    √ cancels the booking and returns the seats (91 ms)
    √ forbids cancelling someone else's booking (84 ms)
    √ refuses to cancel twice (87 ms)
    √ refuses once the event has started (74 ms)
    √ returns 404 for an unknown booking (42 ms)
PASS tests/integration/events.test.ts
  GET /api/events
    √ lists upcoming events only (87 ms)
    √ requires a token (45 ms)
  POST /api/events
    √ lets an admin create an event and echoes the price as a decimal (47 ms)
    √ forbids regular users (45 ms)
    √ rejects a duplicate code with a clear message (51 ms)
    √ rejects a price with three decimals with 400 (46 ms)
    √ rejects a negative price with 400 (36 ms)
    √ rejects fractional seats with 400 (38 ms)
    √ rejects an unknown category with 400 (41 ms)
    √ rejects an invalid date with 400 (37 ms)
    √ rejects an empty code with 400 (36 ms)
    √ rejects a missing field with 400 (43 ms)
  PUT /api/events/:id
    √ updates details when the code is unchanged (66 ms)
    √ rejects another event's code with 409 (75 ms)
    √ does not allow seats to be edited directly (62 ms)
    √ returns 404 for an unknown event (48 ms)
    √ forbids regular users (79 ms)
  DELETE /api/events/:id
    √ deletes an event without bookings (71 ms)
    √ refuses when the event has confirmed bookings (71 ms)
    √ forbids regular users (65 ms)
  POST /api/events/:id/add-seats
    √ adds seats to the event (69 ms)
    √ rejects seats = 0 with 400 (58 ms)
    √ rejects seats = -5 with 400 (56 ms)
    √ rejects seats = 1.5 with 400 (57 ms)
    √ rejects seats = "10" with 400 (59 ms)
    √ forbids regular users (56 ms)
    √ returns 404 for an unknown event (43 ms)
  GET /api/events/search
    √ filters by name and category together (80 ms)
    √ filters by date and price range (87 ms)
    √ rejects a full date-time instead of a date with 400 (42 ms)
    √ rejects an impossible calendar date with 400 (36 ms)
    √ rejects a negative price with 400 (35 ms)
    √ rejects a minimum above the maximum with 400 (40 ms)
    √ rejects a start date after the end date with 400 (34 ms)
    √ rejects an unknown category with 400 (34 ms)
    √ rejects a non-numeric price with 400 (34 ms)
    √ requires a token (33 ms)
PASS tests/integration/auth.test.ts
  POST /api/auth/register
    √ creates a user and returns a token without exposing the password hash (97 ms)
    √ ignores an attempt to register as an admin (78 ms)
    √ rejects a short password with 400 (16 ms)
    √ rejects an invalid email with 400 (3 ms)
    √ rejects a missing name with 400 (3 ms)
    √ rejects a duplicate email with 409 (72 ms)
  POST /api/auth/login
    √ returns a token for valid credentials (139 ms)
    √ rejects bad credentials with 401 (139 ms)
  protected routes
    √ accept a valid token (24 ms)
    √ reject a request with no token (13 ms)
    √ reject a malformed token (3 ms)
    √ reject a token signed with another secret (15 ms)
    √ reject an expired token (23 ms)
    √ reject a token for a user who no longer exists (32 ms)
PASS tests/integration/repositories.test.ts
  PrismaBookingRepository
    √ returns null and leaves seats unchanged when tickets exceed seats (34 ms)
    √ decrements seats and stores a CONFIRMED booking (50 ms)
    √ restores seats and marks the booking CANCELLED with cancelledAt (69 ms)
    √ returns null and restores nothing when the booking is already cancelled (80 ms)
    √ lists a user's bookings newest first with the event attached (69 ms)
    √ counts only confirmed bookings for an event (77 ms)
  PrismaEventRepository
    √ matches name case-insensitively and bounds startsAt inclusively (57 ms)
    √ filters by category, venue and price range, ordered by start time (50 ms)
    √ adds seats to an event (28 ms)
    √ updates event details (27 ms)
    √ deletes an event together with its cancelled bookings (59 ms)
    √ finds an event by its code (19 ms)
  PrismaUserRepository
    √ creates and finds users by email and id (20 ms)
PASS tests/integration/app.test.ts
  app-wide behaviour
    √ reports health without authentication (5 ms)
    √ answers unknown routes with a 404 in the standard error shape (2 ms)
    √ answers malformed JSON with a 400 instead of crashing (11 ms)
PASS tests/unit/authService.test.ts
  AuthService.register
    √ stores a lowercased email with the USER role and returns a token
    √ rejects an email that is already registered, ignoring case (5 ms)
  AuthService.login
    √ returns a token for valid credentials, whatever the email case
    √ gives the same error for an unknown email and a wrong password
PASS tests/unit/eventService.test.ts
  EventService.create
    √ stores the price in cents
    √ rejects a duplicate event code (5 ms)
    √ rejects a price with more than two decimals (5 ms)
  EventService.update
    √ changes the given fields only (1 ms)
    √ rejects a code already used by another event
    √ accepts the event keeping its own unchanged code
    √ rejects an unknown event (1 ms)
  EventService.delete
    √ refuses to delete an event that has confirmed bookings (3 ms)
    √ deletes an event whose bookings are all cancelled
    √ rejects an unknown event
  EventService.listUpcoming
    √ returns only events that have not started, earliest first (1 ms)
  EventService.addSeats
    √ adds seats to the event
    √ rejects an unknown event
  EventService.search
    √ returns only upcoming events when no criteria are given
    √ combines name and category with AND
    √ filters by venue
    √ treats the date range as whole days in India time (1 ms)
    √ includes past events when a start date is given explicitly
    √ filters by an inclusive price range
PASS tests/unit/bookingService.test.ts
  BookingService.book
    √ rejects 0 tickets and leaves seats unchanged (5 ms)
    √ rejects -1 tickets and leaves seats unchanged
    √ rejects 2.5 tickets and leaves seats unchanged
    √ rejects an unknown event (1 ms)
    √ rejects an event that has already started
    √ rejects more tickets than seats available and leaves seats unchanged (1 ms)
    √ says "1 seat" rather than "1 seats" when one is left
    √ can book exactly the remaining seats
    √ stores total = current price x tickets, booked now, as CONFIRMED
    √ keeps the booked total when the event price changes later
  BookingService.cancel
    √ marks the booking cancelled now and returns its seats
    √ rejects an unknown booking
    √ forbids cancelling someone else's booking
    √ refuses to cancel twice and returns the seats only once
    √ refuses once the event has started
  BookingService.listMine
    √ returns only the caller's bookings, newest first, with their events
PASS tests/unit/istDateRange.test.ts
  IST day boundaries
    √ starts the day at midnight India time
    √ ends the day at the last millisecond India time
PASS tests/unit/money.test.ts
  toCents
    √ converts a decimal amount to whole cents (1 ms)
    √ rejects amounts with more than two decimal places (5 ms)
    √ rejects negative amounts
  fromCents
    √ converts cents back to a decimal amount
    √ keeps multiplication exact when done in cents
Test Suites: 10 passed, 10 total
Tests:       131 passed, 131 total
Snapshots:   0 total
Time:        7.613 s, estimated 11 s
Ran all test suites.
```

## Frontend: `cd frontend && npx vitest run --coverage`

Component and page tests use Vitest and React Testing Library, with `fetch` mocked at the network edge.

```text
 RUN  v4.1.12 C:/Users/prajwal/Incubyte/frontend
      Coverage enabled with v8
 Test Files  8 passed (8)
      Tests  25 passed (25)
   Start at  22:31:53
   Duration  12.28s (transform 3.43s, setup 24.23s, import 9.58s, tests 15.22s, environment 30.10s)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   84.87 |    83.96 |   78.99 |   87.07 |                   
 src/api           |   81.08 |       80 |   72.22 |   87.87 |                   
  auth.ts          |      50 |      100 |      50 |      50 | 9                 
  client.ts        |   85.71 |     82.6 |      75 |     100 | 37,40-44          
  events.ts        |   57.14 |    66.66 |      50 |   57.14 | 15-19,31          
  searchQuery.ts   |     100 |       75 |     100 |     100 | 7                 
 src/auth          |   80.76 |    83.33 |      80 |   83.33 |                   
  AuthContext.tsx  |   80.76 |    83.33 |      80 |   83.33 | 33-35,48          
 src/components    |   87.12 |    87.03 |   82.69 |   89.18 |                   
  ...eatsModal.tsx |      75 |    83.33 |     100 |      75 | 22-23,30-31       
  ...ingDialog.tsx |    87.5 |      100 |   66.66 |   92.85 | 47                
  EventCard.tsx    |     100 |    83.33 |     100 |     100 | 44-45             
  Modal.tsx        |     100 |       50 |     100 |     100 | 14                
  Toast.tsx        |   21.42 |        0 |   22.22 |      30 | 15-28             
 src/pages         |   80.26 |    83.33 |      70 |   81.33 |                   
  AdminPage.tsx    |   66.66 |       75 |   52.94 |   66.66 | ...13-121,128,137 
  ...kingsPage.tsx |   80.76 |       85 |    87.5 |      84 | 16,31-32,106      
 src/test          |     100 |       80 |     100 |     100 |                   
  utils.tsx        |     100 |       80 |     100 |     100 | 37                
-------------------|---------|----------|---------|---------|-------------------
=============================== Coverage summary ===============================
Statements   : 84.87% ( 247/291 )
Branches     : 83.96% ( 110/131 )
Functions    : 78.99% ( 94/119 )
Lines        : 87.07% ( 229/263 )
================================================================================
```
