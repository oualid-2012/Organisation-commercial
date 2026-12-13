# Globe Business Manager 3D

A production-ready 3D Globe Business Management CRM built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Mapbox GL JS**, **Supabase**, **Recharts**, and **Lucide Icons**.

## Features

- **3D Earth & City View**: Mapbox GL JS v3 globe projection, space fog atmosphere, satellite imagery, 3D extruded buildings (`fill-extrusion`), animated pulsing category markers, marker clustering, hover popups, smooth `flyTo` transitions, and fullscreen mode.
- **Business Management**: Full CRUD with Zod validation, search, city/category filters, CSV & Excel (`.xlsx`) import with explicit user confirmation for geocoded addresses, and CSV/XLSX export.
- **Order Management**: Linked to businesses via foreign keys, supporting status updates (`Pending`, `In Progress`, `Completed`, `Cancelled`), priorities, delivery dates, and order history.
- **Notes & Action Items**: Business-linked notes with priority (`Low`, `Medium`, `High`) and completion toggling (`Open` / `Completed`).
- **Executive Dashboard**: Live KPI cards, Recharts visualizations (Orders Overview & Business Distribution by City), upcoming deliveries, latest orders, latest notes, and activity logs.
- **Supabase Auth & RLS**: Profiles, Businesses, Orders, Notes, and Activity Logs protected by PostgreSQL Row Level Security (`public.is_admin()`).

---

## Required Environment Variables

Create a `.env.local` file in the project root (copy `.env.example`):

```env
# Required for Mapbox 3D Globe, Satellite Imagery, and 3D Buildings
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=

# Optional server-side Mapbox token for /api/geocode (falls back to NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN or OpenStreetMap Nominatim)
MAPBOX_ACCESS_TOKEN=

# Required for Supabase Auth & Persistent PostgreSQL Storage
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Never commit `.env.local` or hardcode API keys in source files.

---

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase Database & RLS
1. Create a new project in [Supabase](https://supabase.com/).
2. Open **SQL Editor** and run [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql).
   - This creates `profiles`, `businesses`, `orders`, `notes`, `activity_logs`, indexes, `updated_at` triggers, the `handle_new_user()` trigger (first registered user automatically becomes `admin`), and Row Level Security policies.
3. *(Optional)* If you want sample `[DEMO]` records, run [`supabase/seed_demo.sql`](./supabase/seed_demo.sql).
4. Copy your **Project URL** and **anon public key** from **Project Settings → API** into `.env.local`.

### 3. Configure Mapbox GL JS
1. Create a free access token at [Mapbox](https://account.mapbox.com/).
2. Add `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=your_token` to `.env.local`.

### 4. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000), create your first account (automatically assigned the `admin` role), and start managing businesses on the 3D globe.

*(If Supabase env vars are not set yet, `/login` also provides a **Launch Local Demo Mode (DEMO)** option for immediate testing.)*
