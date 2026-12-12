# PostgreSQL and free hosting migration

The user approved moving from SQLite to PostgreSQL to prepare for free Vercel + Neon hosting. The free hosting options evaluated did not offer persistent storage for the local SQLite file; this is a hosting constraint, not a claim that SQLite cannot be hosted.

1. Add failing regression tests for PostgreSQL case-insensitive search and safe test database configuration. Keep existing booking/cancellation race tests.
2. Switch Prisma to PostgreSQL, replace the SQLite migration with a PostgreSQL initial migration, remove SQLite connection serialization, and explicitly preserve case-insensitive search.
3. Use separate development/test PostgreSQL databases. Apply migrations without resetting development data. Add local Docker Compose and PostgreSQL CI service; test configuration must reject non-test destinations before clearing tables.
4. Add a reusable Express runtime and Vercel entry point, frontend SPA rewrites and deployment instructions. Keep secrets outside Git. Use pooled Neon runtime and direct migration URLs.
5. Verify real PostgreSQL migrations, full tests/coverage, builds, lint, seed and API health; independently review the diff. Update README/test report with actual evidence. Preserve original transcript files and existing SQLite data.

Live deployment depends on authenticated Neon/Vercel accounts. Prepare locally without claiming deployment is complete.
