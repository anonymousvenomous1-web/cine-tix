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

3. **Push Prisma schema & seed database**
   ```bash
   npx prisma db push
   npm run db:seed
   ```
   Or trigger `POST /api/seed` after deployment.

4. **Run locally**
   ```bash
   npm run dev
   ```

## Default Seeded Accounts

| Role | Email | Password |
|---|---|---|
| `ADMIN` | `admin@cinetix.io` | `admin123` |
| `CASHIER` | `cashier@cinetix.io` | `cashier123` |
| `CUSTOMER` | `customer@cinetix.io` | `customer123` |

## REST API Endpoints (CORS Enabled)

- `GET /api/health` — Service & PostgreSQL connection check
- `POST /api/seed` — Initialize default users, movies, showtimes, and sample bookings
- `POST /api/auth/login` — Authenticate `{ email, password }` → `{ token, user }`
- `GET /api/movies`, `POST /api/movies` — List/create movies
- `GET /api/movies/[id]`, `PUT /api/movies/[id]`, `DELETE /api/movies/[id]` — Movie detail/update/delete
- `GET /api/showtimes?movieId=...`, `POST /api/showtimes` — Manage schedules & studios
- `GET /api/seats?showtimeId=...` — Occupied `PAID` seat codes for a showtime
- `POST /api/bookings` — Serializable transactional seat booking + `CTX-XXXXX` receipt & QR string
- `GET /api/bookings?userId=...` / `?date=YYYY-MM-DD` — Customer history or daily cashier statement
- `GET /api/admin/analytics` — Total revenue, tickets sold, Cash vs QRIS breakdown, 7-day daily revenue
- `GET /api/users`, `POST /api/users` — Admin-only user management (`Bearer` JWT required)

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the project in Vercel and set `DATABASE_URL`, `DIRECT_URL`, and `JWT_SECRET`.
3. Vercel automatically runs `npm run build` (`prisma generate && next build`).
4. Run `npx prisma db push` against your production database, then visit `/api/seed` once.
# cine-tix
