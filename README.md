# Cine-Tix

<p align="center">
  <strong>Omnichannel Cinema Ticketing and Box Office Cloud</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Android%20Studio-3DDC84?style=for-the-badge&logo=androidstudio&logoColor=white" alt="Android Studio" />
  <img src="https://img.shields.io/badge/WPF-512BD4?style=for-the-badge&logo=dotnet&logoColor=white" alt="WPF" />
</p>

## Professional Review

Cine-Tix is a centralized cinema operations platform designed to connect customer-facing mobile access, web ticketing, and Windows box office workstations through one API and database. The system brings movie catalogs, screening schedules, seat availability, bookings, watchlists, customer records, and revenue information into a single operational flow.

The web application is built with Next.js 16 App Router, React 19, TypeScript, Tailwind CSS, Prisma, and PostgreSQL. It presents the public cinema experience and exposes administrative and booking operations through CORS-enabled REST endpoints. Authentication uses JWT bearer tokens, while role-based access separates customer actions from cashier and administrator capabilities.

The booking workflow is a significant part of the product's operational design. Showtime availability is based on seating data, and booking changes keep the reserved seat state synchronized. Server-side logic calculates ticket totals and binds customer bookings to their authenticated user identity. This reduces reliance on clients to enforce pricing and ownership rules.

Cine-Tix is structured for three practical channels:

- **Android mobile:** customers browse movies, reserve seats, receive QR-based booking receipts, and maintain watchlist activity.
- **Windows WPF POS:** box office staff manage cinema operations through a desktop interface using the same secured backend.
- **Web cloud:** customers and administrators access the public catalog and management services through the Next.js application.

Administrators can manage movies, showtimes, users, bookings, watchlist records, and analytics. Customer-facing endpoints are intended to remain limited to the user's own account. Cinema data, authentication, and admin controls are separated at the API layer, with protected mutations requiring an authenticated administrator bearer token.

The project has a clear foundation for a distributed ticketing system. Its strongest architectural features are shared server-side booking logic, transactional database operations, role-aware API access, and a schema that covers the complete cinema workflow. Local seed data, health checks, and documented deployment steps also make the system practical to evaluate and operate in development.

## Technology Stack

| Area | Technology |
|---|---|
| Web application | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL with Prisma ORM |
| Database hosting | Supabase-compatible PostgreSQL configuration |
| Authentication | JWT bearer tokens with password hashing |
| Android client | Java and Android Studio |
| Box office client | WPF and C# |
| API | CORS-enabled Next.js Route Handlers |

## Quick Start

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure the environment:

   Copy `.env.example` to `.env`, then set the database and authentication values:

   ```env
   DATABASE_URL="postgresql://..."
   DIRECT_URL="postgresql://..."
   JWT_SECRET="your-secure-random-secret"
   ```

3. Apply the Prisma schema and create local demonstration data:

   ```bash
   npx prisma db push
   npm run db:seed
   ```

   Do not run the demonstration seeder against production. The `/api/seed` route is disabled in production.

4. Start the development server:

   ```bash
   npm run dev
   ```

## Development Seed Data

The local demonstration seeder creates predictable accounts for development. Use it only with a disposable development database and never use demonstration credentials in production.

## REST API Endpoints

### Health and Authentication

- `GET /api/health`: Service and PostgreSQL connection check
- `POST /api/seed`: Development-only seed operation; rejected in production
- `POST /api/auth/login`: Authenticate an email and password, then return a token and user
- `POST /api/auth/register`: Create a customer account with a hashed password

### Movies and Showtimes

- `GET /api/movies`: Public movie listing
- `POST /api/movies`: Create a movie; requires an `ADMIN` bearer JWT
- `GET /api/movies/[id]`: Public movie detail
- `PUT /api/movies/[id]`: Update a movie; requires an `ADMIN` bearer JWT
- `DELETE /api/movies/[id]`: Delete a movie when it has no referencing watchlist entries; requires an `ADMIN` bearer JWT
- `GET /api/showtimes?movieId=...`: Public screening listing
- `POST /api/showtimes`: Create a screening; requires an `ADMIN` bearer JWT
- `PUT /api/showtimes/[id]`: Update a screening; requires an `ADMIN` bearer JWT
- `DELETE /api/showtimes/[id]`: Delete a screening; requires an `ADMIN` bearer JWT

### Seats and Bookings

- `GET /api/seats?showtimeId=...`: Current seat availability
- `POST /api/bookings`: Create a transactional booking
- `GET /api/bookings?userId=...`: Read customer bookings or order history
- `GET /api/bookings?date=YYYY-MM-DD`: Read bookings for a date
- `PUT /api/bookings/[id]`: Update order status and synchronize seat availability; requires an `ADMIN` bearer JWT
- `DELETE /api/bookings/[id]`: Delete an order and synchronize seat availability; requires an `ADMIN` bearer JWT

### Watchlists and Users

- `GET /api/watchlist`: List watchlist and watched-history entries; requires an `ADMIN` bearer JWT
- `POST /api/watchlist`: Create a customer movie entry; requires an `ADMIN` bearer JWT
- `PUT /api/watchlist/[id]`: Update an entry status; requires an `ADMIN` bearer JWT
- `DELETE /api/watchlist/[id]`: Delete an entry; requires an `ADMIN` bearer JWT
- `GET /api/users`: List users; requires an `ADMIN` bearer JWT
- `POST /api/users`: Create a user; requires an `ADMIN` bearer JWT
- `PUT /api/users/[id]`: Update a user; requires an `ADMIN` bearer JWT
- `DELETE /api/users/[id]`: Delete a user when no order history exists; requires an `ADMIN` bearer JWT

### Analytics

- `GET /api/admin/analytics`: Revenue and ticket analytics; requires an `ADMIN` bearer JWT

## Deployment to Vercel

1. Push the repository to GitHub.
2. Import the project in Vercel and set `DATABASE_URL`, `DIRECT_URL`, and a unique random `JWT_SECRET` containing at least 32 characters.
3. Vercel runs `npm run build`, which executes Prisma generation and the Next.js production build.
4. Back up the target database and review the Prisma schema change before applying it. This feature adds the `watchlist` table, so deploy the schema before using the related API.
5. For the repository's `db:push` workflow, set `DATABASE_URL` and `DIRECT_URL` to the intended database and run `npm run db:push`.
6. Do not call `/api/seed` in production. Create the initial administrator through a trusted administrative process.
7. Deploy the API routes before connecting WPF CRUD operations. Movie, showtime, customer, order, and watchlist mutations require a logged-in `ADMIN` bearer token.
