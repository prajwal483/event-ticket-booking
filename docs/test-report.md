# Test Report

Verified on 12 December 2026 in the current Windows checkout. This report summarizes fresh command output; it is not a raw transcript.

## Results

| Check | Result |
| --- | --- |
| Backend `npm test` | 11 suites, 154 tests passed |
| Frontend `npm test` | 10 files, 34 tests passed |
| Backend `npm run test:coverage` | 154 tests passed |
| Frontend `npm run test:coverage` | 34 tests passed |
| Backend `npm run build` | Passed |
| Frontend `npm run build` | Passed |
| Backend `npm run lint` | Passed |
| Frontend `npm run lint` | Exit 0, six existing React warnings |

## Coverage

| Suite | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- |
| Backend | 98.17% | 92.03% | 100% | 98.48% |
| Frontend | 85.59% | 80.47% | 80% | 87.3% |

Backend integration tests use a real, separate PostgreSQL 15 test database. Frontend tests use React Testing Library with mocked network responses. Coverage includes all configured source files.

## Regression verification

Before the production fixes, the focused frontend run failed three assertions: unchanged fields were included in edits, the past-event timestamp lost precision and was resent, and Cancel stayed visible after the event started. The focused backend run failed three assertions covering deletion of cancelled booking history and the updated conflict message. After the fixes, both complete suites and both coverage runs passed.

Deletion now rejects any event with booking history. The admin form sends only changed fields, preserving an unchanged date. My Bookings reevaluates start time every minute and removes cancellation controls after the event starts.

## Reproduce

From each application directory, run `npm test`, `npm run test:coverage`, `npm run build`, and `npm run lint`.

The backend was verified using local PostgreSQL 15 on port 55432 with `TEST_DATABASE_URL` pointing to the dedicated `ticketly_test` database. All 154 tests passed, including booking/cancellation concurrency and the new test-database safety checks. The initial PostgreSQL run exposed three case-insensitive search regressions; adding explicit PostgreSQL insensitive search mode fixed them.

Running both apps' suites concurrently on this Windows machine caused frontend user-event timeouts under CPU load. The frontend was rerun with `npm test -- --maxWorkers=2`: all 34 tests passed, followed by a successful build and lint. Existing React lint warnings remain.

The fresh PostgreSQL development database also accepted the migration and seed successfully. The Neon schema migration and demo seed completed successfully. A local Express runtime connected to Neon passed health, admin login, seven-upcoming-event listing, and case-insensitive search smoke checks. This verifies the database connection, not a public Vercel deployment. No integration tests were run against Neon.

## After hours frontend redesign

Fresh `npm run test:coverage -- --maxWorkers=2` passed all 34 tests after the redesign. Build passed and lint exited 0 with the same six React warnings. The backend code was unchanged by this visual redesign; the PostgreSQL results above are from the prior migration verification.

Actual browser checks covered login/register, event discovery, booking and cancellation, booking status, admin table and event form. Responsive checks used 320px, 375px, 701px and 1440px viewports. At 320px, document scroll width and client width both measured 305px; at 375px, both measured 360px. A temporary local event with a 200-character unbroken name, 200-character venue and 50-character code also stayed within the phone viewport, and was removed after inspection. Booking and cancellation restored the local event's seat count from 120 to 119 to 120. Original booking/business tests were retained; no tests of cosmetic class strings were added.

Public rollout verification (12 December 2026): GitHub Actions run 48957259302 passed for implementation commit d6f1081. Both Vercel projects reported successful deployments. The live frontend login at https://event-ticket-booking-sigma-two.vercel.app/login rendered the new design at 375px with scroll width equal to client width (375px). Public API checks passed health, admin login, CORS for the frontend origin, and listing seven upcoming events. These checks were read-only apart from authentication; no production bookings were created.
