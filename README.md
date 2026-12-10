# Cine-Tix — Omnichannel Cinema Ticketing & Box Office Cloud

Cine-Tix is a Next.js 16 (App Router), TypeScript, Tailwind CSS, and PostgreSQL (Prisma ORM) web application and CORS-enabled REST API backend connecting **Android Mobile (Java)**, **Windows Box Office POS (WPF C#)**, and **Web Cloud**.

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and set your PostgreSQL / Supabase connection strings:
   ```env
   DATABASE_URL="postgresql://..."
   DIRECT_URL="postgresql://..."
   JWT_SECRET="your-secure-random-secret"
   ```

3. **Push Prisma schema & seed local development data**
   ```bash
   npx prisma db push
   npm run db:seed
   ```
   Do not run the demo seeder against production. The `/api/seed` route is disabled in production.

4. **Run locally**
   ```bash
   npm run dev
   ```

## Development seed data

The local demo seeder creates predictable demo accounts. Use it only with a disposable development database; never use those credentials in production.

## REST API Endpoints (CORS Enabled)

- `GET /api/health` — Service and PostgreSQL connection check
- `POST /api/seed` — Development only; rejected in production
- `POST /api/auth/login` — Authenticate `{ email, password }` and return `{ token, user }`
- `GET /api/movies` — Public movie listing
- `POST /api/movies` — Create movie; requires `ADMIN` bearer JWT
- `GET /api/movies/[id]` — Public movie detail
- `PUT /api/movies/[id]`, `DELETE /api/movies/[id]` — Update/delete movie; requires `ADMIN` bearer JWT
- `GET /api/showtimes?movieId=...` — Public screening listing
- `POST /api/showtimes`, `PUT /api/showtimes/[id]`, `DELETE /api/showtimes/[id]` — Manage screenings; requires `ADMIN` bearer JWT
- `GET /api/seats?showtimeId=...` — Current seat availability
- `POST /api/bookings` — Transactional seat booking; the server calculates the ticket total
- `GET /api/bookings?userId=...` / `?date=YYYY-MM-DD` — Booking history/report data
- `GET /api/admin/analytics` — Revenue and ticket analytics; requires `ADMIN` bearer JWT
- `GET /api/users`, `POST /api/users` — Admin-only user management (`Bearer` JWT required)

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the project in Vercel and set `DATABASE_URL`, `DIRECT_URL`, and a unique random `JWT_SECRET` of at least 32 characters.
3. Vercel automatically runs `npm run build` (`prisma generate && next build`).
4. Apply the Prisma schema to the production database using your approved migration process. Do not call `/api/seed` in production; create the initial admin through a trusted one-off administrative process.
5. Deploy the changed API routes before using WPF CRUD. Movie and showtime writes require the logged-in ADMIN bearer token.
# cine-tix
