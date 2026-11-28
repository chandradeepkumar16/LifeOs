# LifeOS — Your entire life, organized in one place

A personal and family life-management platform. Organize important documents, bills, subscriptions, warranties, household assets, renewals, reminders and family responsibilities in one secure place.

## Quick Start

```bash
# 1. Navigate to the project
cd "E:\Codes-Projects\reverse engineering\LifeOs"

# 2. Install dependencies (npm cache stays on E: drive)
set npm_config_cache=E:\Codes-Projects\reverse engineering\LifeOs\.npm-cache
npm install --legacy-peer-deps

# 3. Push database schema (creates prisma/dev.db SQLite file)
npx prisma db push

# 4. Generate Prisma client
npx prisma generate

# 5. Seed demo data
node --experimental-strip-types prisma/seed.ts

# 6. Start dev server
npx next dev
```

Open **http://localhost:3000**

### Demo Account

| Field    | Value              |
|----------|--------------------|
| Email    | `demo@lifeos.local`|
| Password | `Password123!`     |

---

## Architecture

```
src/
├── app/                     # Next.js App Router pages + API routes
│   ├── api/                 # REST API endpoints
│   │   ├── auth/            # Register, login, logout, password reset
│   │   ├── dashboard/       # Aggregated dashboard data
│   │   ├── documents/       # Document CRUD + file attachments
│   │   ├── bills/           # Bill management + mark paid
│   │   ├── subscriptions/   # Subscription tracker
│   │   ├── warranties/      # Purchase + warranty management
│   │   ├── assets/          # Household asset tracking
│   │   ├── reminders/       # Reminder engine + dispatch
│   │   ├── notifications/   # In-app notification inbox
│   │   ├── family/          # Household members + invitations
│   │   ├── analytics/       # Financial analytics
│   │   ├── search/          # Unified cross-entity search
│   │   ├── ai/extract/      # AI document metadata extraction
│   │   ├── export/          # Full data export (JSON)
│   │   └── files/           # Secure file serving
│   ├── login/               # Login page
│   ├── register/            # Registration page
│   ├── forgot-password/     # Forgot password
│   ├── reset-password/      # Password reset
│   ├── documents/           # Documents UI
│   ├── bills/               # Bills UI
│   ├── subscriptions/       # Subscriptions UI
│   ├── warranties/          # Warranties UI
│   ├── assets/              # Assets UI
│   ├── reminders/           # Reminders + notifications UI
│   ├── family/              # Family workspace UI
│   ├── analytics/           # Charts + spending analytics UI
│   ├── search/              # Global search UI
│   ├── settings/            # Profile, preferences, data export, delete
│   └── page.tsx             # Dashboard
├── components/
│   └── AppShell.tsx         # Sidebar + mobile nav + theme toggle
├── lib/
│   ├── prisma.ts            # Prisma client singleton
│   ├── auth.ts              # JWT sessions, password hashing, RBAC
│   ├── storage.ts           # Local file upload/download/delete
│   ├── rate-limit.ts        # In-memory rate limiter
│   └── ai/provider.ts       # AI abstraction (OpenAI-compatible + local fallback)
├── middleware.ts             # Auth-protecting all routes
prisma/
├── schema.prisma            # Full database schema (18 models)
├── seed.ts                  # Demo data seeder
├── dev.db                   # SQLite database (auto-created)
```

## Tech Stack

| Layer        | Technology                              |
|--------------|-----------------------------------------|
| Framework    | Next.js 16 (App Router, Turbopack)      |
| Language     | TypeScript                              |
| Styling      | Tailwind CSS                            |
| Icons        | Lucide React                            |
| Charts       | Recharts                                |
| Validation   | Zod                                     |
| Database     | SQLite (via Prisma ORM)                 |
| Auth         | JWT (jose) + bcryptjs                   |
| AI           | OpenAI-compatible API (optional)        |
| File Storage | Local filesystem                        |

## Features

### Authentication
- Sign up / Login / Logout
- Forgot password (reset link logged to server console in local dev)
- Password reset
- Profile settings
- Account deletion
- Secure HTTP-only JWT session cookies
- Rate limiting on auth endpoints

### Dashboard
- Stats cards: documents, renewals, bills, subscriptions, warranties, pending tasks
- **"What needs attention?"** — real-time alerts computed from actual data:
  - Car insurance expires in 15 days
  - Electricity bill due tomorrow
  - Netflix renews in 3 days
  - Laptop warranty expires next month
- Recent documents, pending reminders, family activity, recent assets
- Quick action links

### Document Management
- Upload PDF, JPG, PNG, WEBP (10 MB max)
- 11 categories (Identity, Financial, Insurance, Medical, etc.)
- Full metadata: issuer, issue/expiry dates, document number, notes, tags
- Document versioning
- Download and preview
- Filter by category + full-text search
- AI-powered "Extract information" button

### Bills & Payments
- Add bills with category, amount, due date, frequency
- Mark as paid with payment history
- Computed overdue status
- Monthly total calculation

### Subscription Tracker
- Track services with billing cycle (weekly/monthly/quarterly/yearly)
- Monthly + annual cost calculations
- Duplicate subscription detection
- Active/Paused/Cancelled status toggle

### Warranties & Purchases
- Record purchases with auto-warranty creation
- Active vs. expired warranty status
- Linked to assets

### Household Assets
- Track electronics, appliances, vehicles, property
- Brand, model, serial number, purchase details
- Link to warranties and documents

### Reminders & Notifications
- Create reminders with configurable advance notice (30/15/7/1/0 days before)
- Reminder dispatch engine auto-creates in-app notifications
- Notification inbox with read/unread and "Mark all read"
- Linked to documents, bills, subscriptions, warranties

### Family Workspaces
- Create household workspace
- Invite family members by email
- Roles: Owner, Administrator, Member, Viewer
- Server-side RBAC on every API endpoint
- Shared documents, bills, assets across family members

### Global Search
- Search across all entity types simultaneously
- Grouped results by category with counts

### Analytics
- Monthly recurring expenses
- Annual subscription expenses
- Upcoming renewal value
- Active warranties count
- Subscription spend by category (bar chart)
- Document distribution (pie chart)
- Completed vs. pending reminders

### AI Document Intelligence
- Provider abstraction supporting any OpenAI-compatible API
- Deterministic local fallback when no API key is set
- Extracts: document type, title, issuer, dates, amounts, reference numbers
- Confidence scores displayed
- Never silently saves uncertain values — always asks for confirmation
- Clear warnings distinguish AI-generated from human-verified data

### Security & Privacy
- Server-side authorization on every endpoint
- Household-scoped access control (can't access data by guessing IDs)
- Rate limiting on login/register/forgot-password
- Secure file serving with path traversal protection
- MIME type + file size validation
- HTTP-only session cookies
- No API keys in frontend code
- Data export and account deletion

## Configuration

Copy `.env.example` to `.env`:

```env
# Database (SQLite for local dev)
DATABASE_URL="file:./dev.db"

# Session secret (change in production!)
SESSION_SECRET="lifeos-local-dev-secret-change-in-production-32chars"

# App URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# File storage directory
STORAGE_DIR="./storage/uploads"

# Optional: AI provider (works without it)
AI_API_KEY=""
AI_BASE_URL="https://api.openai.com/v1"
AI_MODEL="gpt-4o-mini"
```

## Commands

| Command                                       | Purpose                        |
|-----------------------------------------------|--------------------------------|
| `npx next dev`                                | Start development server       |
| `npx next build`                              | Production build               |
| `npx next start`                              | Start production server        |
| `npx prisma db push`                          | Push schema to database        |
| `npx prisma generate`                         | Generate Prisma client         |
| `npx prisma studio`                           | Visual database browser        |
| `node --experimental-strip-types prisma/seed.ts` | Seed demo data              |

## Database

Using SQLite for zero-friction local development. The `prisma/dev.db` file is auto-created.

### Models (18 tables)
User, Profile, PasswordResetToken, Household, HouseholdMember, Invitation, Document, DocumentVersion, FileAttachment, Tag, Bill, BillPayment, Subscription, Purchase, Warranty, Asset, Reminder, Notification, ActivityLog

To switch to PostgreSQL for production, change `DATABASE_URL` in `.env` and update `provider` in `prisma/schema.prisma`.

## Design

- Clean, minimal UI inspired by Linear/Notion/Stripe
- Light and dark mode with system preference detection
- Responsive: desktop sidebar + mobile hamburger menu
- Loading skeletons, empty states, confirmation dialogs
- Indigo accent on neutral zinc palette
- Geist font family

## Limitations (Local Dev)

- **Email**: Password reset links are logged to server console (no SMTP configured)
- **AI**: Works with deterministic local extraction when `AI_API_KEY` is not set
- **File storage**: Local filesystem (`./storage/uploads/`); switch to Supabase Storage for production
- **Background jobs**: Reminder dispatch runs on API request; for production, add a cron job or background worker
- **No APK**: This is a Next.js web application; for Android, wrap with Capacitor or build a React Native client against the same API

## License

Private — not open source.
