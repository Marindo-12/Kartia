# Kartati

Kartati is a campus platform that brings student life, school services, and participation into one place. Students can use one account to keep track of attendance, merit points, certificates, campus purchases, activities, and opportunities. Teachers, families, vendors, companies, and administrators each have tools suited to their part in the campus community.

The project combines a web application with card-based campus workflows. NFC and barcode experiences are represented in the application, alongside simulated scan flows for development. The goal is to make everyday campus interactions easier to access and easier to follow.

## What you can do

### For students

- View a personal dashboard with balance, activity, progress, and campus updates.
- Track attendance, merit points, levels, streaks, missions, and leaderboard participation.
- Browse the campus store, place orders, and manage student listings.
- Confirm eligible in-person handoffs with an NFC handshake flow and raise order disputes.
- Join teams, take part in company events, and apply for internships or jobs.
- Keep certificates and a portfolio of achievements in one place.
- Manage a student card, choose its design, block it, or request a replacement.

### For teachers and schools

- Record attendance and apply configurable rules for presence, punctuality, grades, and activities.
- Review student progress and class analytics.
- Respond to transaction contestations and manage classroom rules.
- Oversee access points, cards, users, store listings, teams, and audit activity through administration tools.

### For families and campus partners

- Parent accounts can review a child’s attendance, missions, and transactions, and manage available family controls.
- Vendors can receive QR-based payments and review transactions.
- Companies can publish events and job offers, review applications, and engage with students who have consented to share their profiles.
- Campus access points can record whether card-based access was granted or denied.

## Technology

- Next.js 16 with the App Router and React 19
- TypeScript
- PostgreSQL with Prisma
- NextAuth authentication
- Tailwind CSS, GSAP, and Three.js for interface styling and selected visual experiences
- Vitest and Testing Library for the existing automated tests

## Run locally

### Requirements

- Node.js and npm
- Docker Desktop or another way to run PostgreSQL

### 1. Install dependencies

```bash
npm install
```

### 2. Start PostgreSQL

The included Compose file starts PostgreSQL on port `5433` and creates a database named `kartia`:

```bash
docker compose up -d db
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```dotenv
DATABASE_URL="postgresql://kartia:kartia@localhost:5433/kartia?schema=public"
AUTH_SECRET="replace-with-a-long-random-secret"
```

`AUTH_SECRET` is used by the authentication setup. Certificate and receipt signing can use `CERTIFICATE_SIGNING_SECRET`; when it is unset, the app falls back to `AUTH_SECRET`.

### 4. Set up and seed the database

```bash
npx prisma migrate deploy
npx prisma db seed
```

The seed creates sample users, rules, and store data. It is intended for local development and uses predictable demo passwords, so do not use those credentials in a deployed environment.

### 5. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo accounts

After seeding, these accounts are available for local exploration:

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@kartia.test` | `admin123` |
| Teacher | `teacher@kartia.test` | `teacher123` |
| Student | `student@kartia.test` | `password123` |
| Student | `bob@kartia.test` | `password123` |
| Vendor | `cafe@campus.ma` | `vendor123` |

## Useful commands

```bash
npm run dev       # Start the development server
npm run build     # Generate the Prisma client and build the app
npm start         # Run the production build
npm run lint      # Check source files with ESLint
npm test          # Run the Vitest test suite
npx prisma studio # Browse the local database
```

## Project layout

```text
app/          Pages, layouts, and API route handlers
components/   Shared interface and role-specific components
lib/          Authentication, business logic, and shared utilities
prisma/       Database schema, migrations, and seed data
public/       Images, video, and other static assets
```

The application uses the Next.js App Router: page and API behavior is organized by route under `app/`, with database access and shared logic kept in `lib/` and Prisma.

## Notes

- NFC and campus hardware integrations depend on compatible devices and deployment-specific setup. The repository also includes simulated scan behavior for development.
- Scheduled daily and weekly jobs are exposed as API routes and require a `CRON_SECRET` when used by a scheduler.
- Store, access, attendance, and account actions depend on a correctly configured database and the appropriate signed-in role.
