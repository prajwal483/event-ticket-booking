# Deploy to Neon and Vercel

PostgreSQL replaces SQLite because the free hosting options evaluated did not offer persistent disk storage for the local database file. Neon stores the database independently of Vercel deployments. Both providers have free-plan usage limits.

## 1. Initialize Neon

Create a Neon PostgreSQL project, preferably near your backend region. Save the pooled connection URL privately as `DATABASE_URL` and the direct (non-pooler) URL as `DIRECT_URL`. Keep SSL options supplied by Neon. Never commit either credential.

From `backend/`, with these two environment variables set to the intended Neon database, run:

```bash
npm ci
npm run db:generate
npm run db:migrate
npm run seed
```

Set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` before seeding a public deployment. The seed is safe to repeat for event codes, but it does not change an existing admin password. This initializes fresh demo data; it does not import old SQLite records. Never run integration tests against Neon: they require a separate local `_test` database and clear its tables.

## 2. Deploy backend

Import this GitHub repository as a Vercel project with **Root Directory: `backend`** and framework **Express**. The root `index.ts` exports the Express app without a port listener. The repository's backend build command generates Prisma Client and type-checks the build.

Set production environment variables in Vercel:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Neon pooled URL; add `connection_limit=5` to bound connections per function instance |
| `DIRECT_URL` | Neon direct URL for migration tooling |
| `JWT_SECRET` | A long randomly generated secret |
| `CORS_ORIGIN` | Exact public frontend origin (no trailing slash) |

Select Singapore (`sin1`) for the backend if using a Singapore Neon database. Run database migrations once before the first deployment, and explicitly before deploying future schema changes. They are intentionally not run automatically for every preview build; preview deployments must not modify a production schema.

After deployment, verify `https://YOUR-BACKEND.vercel.app/api/health` responds with `{"status":"ok"}`.

## 3. Deploy frontend

Import the same repository as a second Vercel project with **Root Directory: `frontend`**, framework **Vite**, build command `npm run build`, and output directory `dist`. Set `VITE_API_URL` to the backend's public origin with no trailing slash. `vercel.json` provides React Router deep-link rewrites.

Set the backend `CORS_ORIGIN` to this frontend's exact URL and redeploy the backend. Redeploy the frontend whenever its build-time API URL changes. Verify login, event search, booking, cancellation, and admin management from the public frontend. Ensure the assessment reviewer can access both URLs without Vercel authentication.

## 4. GitHub and automatic deployment

Vercel Git integration deploys changes automatically. GitHub Actions separately builds, lints, and tests both apps, with an isolated PostgreSQL service for integration tests. A Vercel deployment must not be described as gated on CI unless that gate is explicitly configured and verified.

Documentation: [Express on Vercel](https://vercel.com/docs/frameworks/backend/express), [Prisma and Neon](https://www.prisma.io/docs/orm/v6/overview/databases/neon), [Neon pricing](https://neon.com/pricing).
