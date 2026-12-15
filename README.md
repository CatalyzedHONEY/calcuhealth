# CalcuHEALTH

Multi-tenant SaaS platform built for independent doctors and outpatient clinics—giving every clinic an online directory presence, a 30-second public appointment page (`/c/:slug`), a live waiting-room token display (`/queue/:slug`), and an exceptional doctor dashboard (`/dashboard`).

---

## Key Features

- **Multi-Doctor Directory (`/`)**: Patients can search clinics by doctor, specialty, or city and book online without creating an account.
- **Auto-Generated Clinic Page (`/c/:slug`)**: Displays doctor credentials, clinic timings, address, consultation fee, and real-time available slots.
- **Self-Serve Clinic Onboarding (`/signup`)**: Any doctor can sign up, configure their clinic details, and go live immediately.
- **Doctor Command Center (`/dashboard`)**:
  - **Live Queue & Walk-Ins**: Unified online + walk-in token queue (`waiting → called → checked_in → consulting → completed`).
  - **60-Second Consult & Rx Workspace**: Captures vitals, clinical notes, custom required fields, and structured prescriptions with **1-click printable PDF Rx** and reusable templates.
  - **Patients & Appointments**: Full patient directory with allergy alerts, visit history, and appointment check-in.
  - **Clinic & Required Fields Builder**: Doctors configure their profile, working hours, fees, and customize which consultation fields are visible or mandatory.
- **Dual-Mode Architecture**:
  - **Interactive Local Mode (Zero Config)**: Works out of the box using `localStorage` pre-seeded with multi-specialty demo clinics.
  - **Live Supabase Mode**: Connect a Supabase project via `.env` for cloud auth, PostgreSQL Row-Level Security (RLS) tenant isolation, and atomic RPCs.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, Radix UI, Lucide Icons, React Router v7
- **Backend / Database**: Supabase, PostgreSQL, Row-Level Security (RLS)

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Configure Supabase for live cloud mode
cp .env.example .env
# Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

# 3. Run the development server
npm run dev
```

Open `http://localhost:5173` to explore the public doctor directory, click **Try Live Doctor Dashboard**, or register a new clinic via `/signup`.

### Available Scripts

- `npm run dev` — Start Vite dev server
- `npm run build` — Type-check (`tsc -b`) and build production bundle
- `npm run lint` — Run ESLint
- `npm test` — Run unit tests

---

## Database, Security & Zero-Cost Deployment

### 1. Supabase Free Tier (Database, Auth, RLS, Realtime)
Run the 4 SQL migrations in `supabase/migrations/` in order inside your Supabase SQL Editor:
1. `20260519000000_create_core_clinics_profiles_patients.sql` — Core `clinics`, `profiles`, `patients` tables
2. `20260520093144_create_appointments_schema.sql` — `appointments` schema and indexes
3. `20260526221355_create_queue_items.sql` — `queue_items` schema, partial unique active queue constraint, and RLS
4. `20260601000000_calcuhealth_platform_schema.sql` — Public clinic fields, `consultations`, `audit_logs`, tenant-isolated RLS policies, and atomic RPCs (`onboard_clinic`, `enqueue_patient`, `book_public_appointment`)

### 2. Deploy Frontend at ₹0 (Vercel / Cloudflare Pages)
SPA rewrites are pre-configured via `vercel.json` and `public/_redirects`:
- **Vercel / Cloudflare Pages:** Connect your GitHub repo (`npm run build`, output `dist/`), add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in environment variables (optional—defaults to Interactive Local Mode if omitted).
- **Custom Domain:** Point your free `.me` / `.tech` / Name.com domain from the **GitHub Student Developer Pack** directly to your deployment.
