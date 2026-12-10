# Fairway Golf Lessons

A responsive golf lesson site with SQLite-backed booking requests, a passcode-protected owner dashboard, and a private business tracker.

## Run locally

Requirements: Node.js 20.9 or later and npm.

```bash
npm install
cp .env.example .env.local
```

Set `ADMIN_PASSCODE` and `ADMIN_SESSION_SECRET` in `.env.local`. The session secret must be at least 32 characters. The default database path is `./data/devgolf.sqlite`; the app creates the directory and initializes or migrates its schema on first use.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Public visitors can request an available lesson time. Open [http://localhost:3000/admin](http://localhost:3000/admin) and enter the admin passcode to manage booking requests, block availability, update prices, and use the business tracker.

## Booking behavior

Booking requests are saved in SQLite and hold their time while pending. The admin can confirm or cancel requests. Schedule availability follows Pacific Time: Monday–Friday, 4–6pm; Saturday–Sunday, 8am–5pm. The owner dashboard can log a confirmed booking into the tracker once; the booking ID links the two records and prevents duplicates.

Visitors see an on-screen request confirmation and can download an `.ics` calendar invite. **Email is not currently sent**, and payment is not collected through the site.

## Production build

```bash
npm run build
npm run start
```

Configure these environment variables in the production runtime:

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSCODE` | Private admin sign-in passcode |
| `ADMIN_SESSION_SECRET` | HMAC signing secret, at least 32 characters |
| `SQLITE_DATABASE_PATH` | Optional path to the SQLite database; defaults to `./data/devgolf.sqlite` |

SQLite requires a persistent, writable filesystem. Deploy as a Node.js server on a single instance with a durable disk or volume, and point `SQLITE_DATABASE_PATH` at that volume. Ephemeral serverless filesystems will lose bookings and tracker data on restart or redeploy; multi-instance deployments need a shared database service instead of a local SQLite file, which this app does not currently integrate.

The admin session is held in an HTTP-only, secure-in-production cookie and expires after eight hours. Tracker records are stored server-side and can be copied/restored as JSON or exported to CSV from the private tracker.
