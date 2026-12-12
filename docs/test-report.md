# Test Report

Verified on 12 December 2026 in the current Windows checkout. This report summarizes fresh command output; it is not a raw transcript.

## Results

| Check | Result |
| --- | --- |
| Backend `npm test` | 10 suites, 148 tests passed |
| Frontend `npm test` | 10 files, 34 tests passed |
| Backend `npm run test:coverage` | 148 tests passed |
| Frontend `npm run test:coverage` | 34 tests passed |
| Backend `npm run build` | Passed |
| Frontend `npm run build` | Passed |
| Backend `npm run lint` | Passed |
| Frontend `npm run lint` | Exit 0, six existing React warnings |

## Coverage

| Suite | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- |
| Backend | 97.97% | 90.67% | 100% | 98.25% |
| Frontend | 85.95% | 83.12% | 80.74% | 88.01% |

Backend integration tests use a real, separate SQLite test database. Frontend tests use React Testing Library with mocked network responses. Coverage includes all configured source files.

## Regression verification

Before the production fixes, the focused frontend run failed three assertions: unchanged fields were included in edits, the past-event timestamp lost precision and was resent, and Cancel stayed visible after the event started. The focused backend run failed three assertions covering deletion of cancelled booking history and the updated conflict message. After the fixes, both complete suites and both coverage runs passed.

Deletion now rejects any event with booking history. The admin form sends only changed fields, preserving an unchanged date. My Bookings reevaluates start time every minute and removes cancellation controls after the event starts.

## Reproduce

From each application directory, run `npm test`, `npm run test:coverage`, `npm run build`, and `npm run lint`.

The initial backend migration setup failed here with an unspecified Prisma schema-engine error. In PowerShell, setting `$env:RUST_LOG='info'` before running the backend commands allowed migration setup and all tests to complete. The underlying environmental failure has not been established; no production workaround was added. The test setup currently suppresses the migration command's output.
