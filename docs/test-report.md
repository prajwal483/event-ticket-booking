# Test Report

Generated on 2026-12-11 by running the commands below on a Windows 11 machine (Node 20).
Output is pasted as produced (colour codes removed).

## Backend: `cd backend && npm run test:coverage`

Unit tests cover the services and domain rules with in-memory fakes; integration tests drive the
real Express app with supertest against a real SQLite test database.

```text
> event-ticket-booking-backend@1.0.0 test:coverage
> jest --runInBand --coverage
PASS tests/integration/events.test.ts
PASS tests/integration/bookings.test.ts
PASS tests/integration/auth.test.ts
PASS tests/integration/repositories.test.ts
PASS tests/unit/eventService.test.ts
PASS tests/integration/app.test.ts
PASS tests/unit/istDateRange.test.ts
PASS tests/unit/money.test.ts
PASS tests/unit/bookingService.test.ts
PASS tests/unit/authService.test.ts
-------------------------|---------|----------|---------|---------|-------------------
File                     | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------------|---------|----------|---------|---------|-------------------
All files                |   97.97 |    90.67 |     100 |   98.26 |                   
 src                     |      95 |    66.66 |     100 |   96.61 |                   
  app.ts                 |     100 |      100 |     100 |     100 |                   
  config.ts              |   85.71 |       50 |     100 |   85.71 | 14                
  container.ts           |     100 |      100 |     100 |     100 |                   
  db.ts                  |      80 |    57.14 |     100 |   88.88 | 15                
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
  limits.ts              |     100 |      100 |     100 |     100 |                   
  money.ts               |     100 |      100 |     100 |     100 |                   
  types.ts               |     100 |      100 |     100 |     100 |                   
 src/middleware          |   94.11 |    95.65 |     100 |   93.33 |                   
  authenticate.ts        |     100 |      100 |     100 |     100 |                   
  errorHandler.ts        |   83.33 |      100 |     100 |   78.57 | 15-16,23          
  requireAdmin.ts        |     100 |      100 |     100 |     100 |                   
  validate.ts            |     100 |       90 |     100 |     100 | 12                
 src/repositories/prisma |   98.68 |       96 |     100 |   98.52 |                   
  bookingRepository.ts   |     100 |      100 |     100 |     100 |                   
  eventRepository.ts     |     100 |       90 |     100 |     100 | 30                
  mappers.ts             |     100 |      100 |     100 |     100 |                   
  prismaErrors.ts        |   91.66 |      100 |     100 |      90 | 28                
  userRepository.ts      |     100 |      100 |     100 |     100 |                   
 src/routes              |     100 |      100 |     100 |     100 |                   
  authRoutes.ts          |     100 |      100 |     100 |     100 |                   
  bookingRoutes.ts       |     100 |      100 |     100 |     100 |                   
  eventRoutes.ts         |     100 |      100 |     100 |     100 |                   
 src/services            |   99.04 |    97.29 |     100 |     100 |                   
  authService.ts         |     100 |      100 |     100 |     100 |                   
  bookingService.ts      |   97.67 |    92.85 |     100 |     100 | 63                
  eventService.ts        |     100 |      100 |     100 |     100 |                   
 src/validation          |     100 |     87.5 |     100 |     100 |                   
  schemas.ts             |     100 |     87.5 |     100 |     100 | 52                
-------------------------|---------|----------|---------|---------|-------------------
Test Suites: 10 passed, 10 total
Tests:       149 passed, 149 total
Snapshots:   0 total
Time:        10.4 s, estimated 13 s
Ran all test suites.
```

### Every backend test, by name: `npx jest --verbose`

```text
PASS tests/integration/events.test.ts
  GET /api/events
    √ lists upcoming events only (96 ms)
    √ requires a token (43 ms)
  POST /api/events
    √ lets an admin create an event and echoes the price as a decimal (47 ms)
    √ forbids regular users (46 ms)
    √ rejects a duplicate code with a clear message (51 ms)
    √ rejects a price with three decimals with 400 (46 ms)
    √ rejects a negative price with 400 (38 ms)
    √ rejects fractional seats with 400 (38 ms)
    √ rejects an unknown category with 400 (39 ms)
    √ rejects an invalid date with 400 (37 ms)
    √ rejects an empty code with 400 (39 ms)
    √ rejects an event dated in the past with a clear 400 (37 ms)
    √ rejects a missing field with 400 (39 ms)
    √ rejects a price above the maximum (an extra-zeros typo) with 400 and keeps listing working (43 ms)
    √ rejects an absurd price with 400 and keeps listing working (43 ms)
    √ rejects more seats than the maximum with 400 and keeps listing working (39 ms)
  PUT /api/events/:id
    √ updates details when the code is unchanged (63 ms)
    √ rejects another event's code with 409 (72 ms)
    √ does not allow seats to be edited directly (57 ms)
    √ returns 404 for an unknown event (45 ms)
    √ forbids regular users (50 ms)
  DELETE /api/events/:id
    √ deletes an event without bookings (80 ms)
    √ refuses when the event has confirmed bookings (74 ms)
    √ forbids regular users (75 ms)
  POST /api/events/:id/add-seats
    √ adds seats to the event (75 ms)
    √ refuses to push the total past the seat maximum and leaves seats unchanged (64 ms)
    √ rejects seats = 0 with 400 (59 ms)
    √ rejects seats = -5 with 400 (62 ms)
    √ rejects seats = 1.5 with 400 (65 ms)
    √ rejects seats = "10" with 400 (64 ms)
    √ forbids regular users (62 ms)
    √ returns 404 for an unknown event (44 ms)
  GET /api/events/search
    √ filters by name and category together (80 ms)
    √ filters by date and price range (90 ms)
    √ rejects a full date-time instead of a date with 400 (47 ms)
    √ rejects an impossible calendar date with 400 (36 ms)
    √ rejects a negative price with 400 (36 ms)
    √ rejects a minimum above the maximum with 400 (35 ms)
    √ rejects a start date after the end date with 400 (38 ms)
    √ rejects an unknown category with 400 (35 ms)
    √ rejects a non-numeric price with 400 (39 ms)
    √ rejects an absurd price with 400 (37 ms)
    √ requires a token (35 ms)
PASS tests/integration/bookings.test.ts
  POST /api/events/:id/book
    √ books tickets, charges price x tickets and reduces seats (61 ms)
    √ rejects tickets sent as a string with 400 and leaves seats unchanged (54 ms)
    √ rejects fractional tickets with 400 and leaves seats unchanged (48 ms)
    √ rejects zero tickets with 400 and leaves seats unchanged (46 ms)
    √ rejects negative tickets with 400 and leaves seats unchanged (46 ms)
    √ rejects no tickets field with 400 and leaves seats unchanged (48 ms)
    √ rejects more tickets than seats available (46 ms)
    √ rejects an event that has already started (46 ms)
    √ returns 404 for an unknown event (34 ms)
    √ requires a token (173 ms)
    √ never oversells when many people book the last seats at once (160 ms)
    √ answers every request (no 500s) during a rush of 60 simultaneous bookings (523 ms)
  GET /api/bookings/me
    √ lists only the caller's bookings, newest first, with event details and cancellable (113 ms)
    √ marks bookings for events that have started as not cancellable (80 ms)
  POST /api/bookings/:id/cancel
    √ cancels the booking and returns the seats (85 ms)
    √ forbids cancelling someone else's booking (81 ms)
    √ refuses to cancel twice (87 ms)
    √ refuses once the event has started (81 ms)
    √ returns 404 for an unknown booking (45 ms)
PASS tests/integration/auth.test.ts
  POST /api/auth/register
    √ creates a user and returns a token without exposing the password hash (106 ms)
    √ ignores an attempt to register as an admin (88 ms)
    √ rejects a short password with 400 (15 ms)
    √ rejects an invalid email with 400 (5 ms)
    √ rejects a missing name with 400 (4 ms)
    √ gives exactly one 201 and one 409 when the same email registers twice at once (215 ms)
    √ rejects a duplicate email with 409 (104 ms)
  POST /api/auth/login
    √ returns a token for valid credentials (141 ms)
    √ rejects bad credentials with 401 (147 ms)
  protected routes
    √ accept a valid token (29 ms)
    √ reject a request with no token (14 ms)
    √ reject a malformed token (3 ms)
    √ reject a token signed with another secret (15 ms)
    √ reject an expired token (25 ms)
    √ reject a token for a user who no longer exists (35 ms)
PASS tests/integration/repositories.test.ts
  PrismaBookingRepository
    √ returns null and leaves seats unchanged when tickets exceed seats (28 ms)
    √ decrements seats and stores a CONFIRMED booking (53 ms)
    √ restores seats and marks the booking CANCELLED with cancelledAt (69 ms)
    √ returns null and restores nothing when the booking is already cancelled (75 ms)
    √ lists a user's bookings newest first with the event attached (76 ms)
    √ counts only confirmed bookings for an event (85 ms)
  PrismaEventRepository
    √ matches name case-insensitively and bounds startsAt inclusively (62 ms)
    √ filters by category, venue and price range, ordered by start time (53 ms)
    √ adds seats to an event (32 ms)
    √ updates event details (33 ms)
    √ refuses, in one atomic step, to delete an event that has a confirmed booking (46 ms)
    √ deletes an event together with its cancelled bookings (82 ms)
    √ finds an event by its code (21 ms)
  database constraint errors
    √ turns a duplicate event code into a ConflictError (97 ms)
    √ turns an update to a taken code into a ConflictError (38 ms)
    √ turns a duplicate email into a ConflictError (23 ms)
    √ turns an event that vanished mid-request into a NotFoundError (17 ms)
  PrismaUserRepository
    √ creates and finds users by email and id (13 ms)
PASS tests/integration/app.test.ts
  app-wide behaviour
    √ reports health without authentication (7 ms)
    √ answers unknown routes with a 404 in the standard error shape (3 ms)
    √ answers malformed JSON with a 400 instead of crashing (10 ms)
PASS tests/unit/money.test.ts
  toCents
    √ converts a decimal amount to whole cents
    √ rejects amounts with more than two decimal places (5 ms)
    √ rejects negative amounts (1 ms)
  fromCents
    √ converts cents back to a decimal amount
    √ keeps multiplication exact when done in cents
PASS tests/unit/bookingService.test.ts
  BookingService.book
    √ rejects 0 tickets and leaves seats unchanged (7 ms)
    √ rejects -1 tickets and leaves seats unchanged
    √ rejects 2.5 tickets and leaves seats unchanged
    √ rejects an unknown event (1 ms)
    √ rejects an event that has already started
    √ rejects more tickets than seats available and leaves seats unchanged (1 ms)
    √ says "1 seat" rather than "1 seats" when one is left
    √ rejects a booking whose total is too large to store
    √ can book exactly the remaining seats
    √ stores total = current price x tickets, booked now, as CONFIRMED
    √ keeps the booked total when the event price changes later
  BookingService.cancel
    √ marks the booking cancelled now and returns its seats
    √ rejects an unknown booking
    √ forbids cancelling someone else's booking (1 ms)
    √ refuses to cancel twice and returns the seats only once
    √ refuses once the event has started
  BookingService.listMine
    √ returns only the caller's bookings, newest first, with their events
PASS tests/unit/eventService.test.ts
  EventService.create
    √ stores the price in cents (1 ms)
    √ rejects a duplicate event code (7 ms)
    √ rejects an event that starts in the past (4 ms)
    √ rejects an event that starts right now
    √ rejects a price with more than two decimals (1 ms)
  EventService.update
    √ changes the given fields only
    √ rejects a code already used by another event
    √ accepts the event keeping its own unchanged code (1 ms)
    √ rejects an unknown event
    √ refuses to move an event into the past
    √ still lets an admin fix the name of an event that has already started (1 ms)
  EventService.delete
    √ refuses to delete an event that has confirmed bookings
    √ deletes an event whose bookings are all cancelled
    √ rejects an unknown event
  EventService.listUpcoming
    √ returns only events that have not started, earliest first (1 ms)
  EventService.addSeats
    √ adds seats to the event
    √ rejects an unknown event (1 ms)
  EventService.search
    √ returns only upcoming events when no criteria are given
    √ combines name and category with AND
    √ filters by venue (1 ms)
    √ treats the date range as whole days in India time
    √ includes past events when a start date is given explicitly
    √ filters by an inclusive price range
PASS tests/unit/istDateRange.test.ts
  IST day boundaries
    √ starts the day at midnight India time
    √ ends the day at the last millisecond India time
PASS tests/unit/authService.test.ts
  AuthService.register
    √ stores a lowercased email with the USER role and returns a token (1 ms)
    √ rejects an email that is already registered, ignoring case (5 ms)
  AuthService.login
    √ returns a token for valid credentials, whatever the email case
    √ gives the same error for an unknown email and a wrong password (1 ms)
Test Suites: 10 passed, 10 total
Tests:       149 passed, 149 total
Snapshots:   0 total
Time:        8.4 s, estimated 11 s
Ran all test suites.
```

## Frontend: `cd frontend && npx vitest run --coverage`

Component and page tests use Vitest and React Testing Library, with `fetch` mocked at the network edge. Coverage counts every source file, including ones no test imports.

```text
 RUN  v4.1.12 C:/Users/prajwal/Incubyte/frontend
      Coverage enabled with v8
 Test Files  10 passed (10)
      Tests  32 passed (32)
   Start at  00:04:07
   Duration  8.45s (transform 1.63s, setup 11.67s, import 5.12s, tests 11.91s, environment 33.96s)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   85.67 |    82.35 |   79.85 |   88.06 |                   
 src               |   89.47 |      100 |   81.81 |   93.75 |                   
  App.tsx          |       0 |      100 |       0 |       0 | 14                
  useNow.ts        |    87.5 |      100 |      80 |     100 |                   
 src/api           |   86.48 |    83.33 |   83.33 |   93.93 |                   
  client.ts        |   85.71 |     82.6 |      75 |     100 | 37,40-44          
  events.ts        |   71.42 |      100 |   66.66 |   71.42 | 15-19             
  searchQuery.ts   |     100 |       75 |     100 |     100 | 7                 
 src/auth          |   84.61 |    83.33 |      90 |    87.5 |                   
  AuthContext.tsx  |   84.61 |    83.33 |      90 |    87.5 | 33-35             
 src/components    |   84.55 |       80 |   79.62 |   86.08 |                   
  ...eatsModal.tsx |      75 |    83.33 |     100 |      75 | 22-23,30-31       
  ...ingDialog.tsx |    87.5 |      100 |   66.66 |   92.85 | 47                
  EventCard.tsx    |     100 |    91.66 |     100 |     100 | 45                
  Layout.tsx       |       0 |        0 |       0 |       0 | 5-13              
  Modal.tsx        |     100 |       50 |     100 |     100 | 14                
  Toast.tsx        |   21.42 |        0 |   22.22 |      30 | 15-28             
 src/pages         |   86.29 |    83.92 |    75.6 |    87.7 |                   
  AdminPage.tsx    |   66.66 |       75 |   52.94 |   66.66 | ...13-121,128,137 
  ...boardPage.tsx |      92 |    81.25 |   83.33 |   95.83 | 77                
  ...kingsPage.tsx |   80.76 |       85 |    87.5 |      84 | 16,31-32,106      
-------------------|---------|----------|---------|---------|-------------------
=============================== Coverage summary ===============================
Statements   : 85.67% ( 293/342 )
Branches     : 82.35% ( 126/153 )
Functions    : 79.85% ( 107/134 )
Lines        : 88.06% ( 273/310 )
================================================================================
```
