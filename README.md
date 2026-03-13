# Academic Grading System — PCC Grade Scale

Next.js + Neon PostgreSQL grading system using the **Pasig City College (PCC)** grading scale.

## Setup

```bash
npm install
cp .env.example .env.local   # add your Neon DATABASE_URL
npm run db:setup              # creates tables + seeds 6 students
npm run dev                   # http://localhost:3000
```

## PCC Grading Scale

| Grade | % Equivalent | Descriptor  |
|-------|-------------|-------------|
| 1.0   | 95–100      | Superior    |
| 1.1–1.5 | 90–94   | Excellent   |
| 1.6–2.0 | 85–89   | Very Good   |
| 2.1–2.5 | 80–84   | Good        |
| 2.6–2.9 | 76–79   | Satisfactory|
| 3.0   | 75          | Passing     |
| 5.0   | —           | Failed      |
| INC   | —           | Incomplete  |

## Subjects
SIA 303, IAS 303, SA 302, IT Elec 4, IT Elec 5, Capstone 1

## Deploy to Vercel
1. Push to GitHub
2. Import at vercel.com → add `DATABASE_URL` env var
3. Seed production DB: `DATABASE_URL="..." node scripts/setup-db.js`
