# StoreIt (StoreDrive)

A modern cloud storage and file-management web application built with **Next.js 16**, **React 19**, **Tailwind CSS**, and **Supabase** (Auth, Postgres with RLS, and Storage).

**Live Demo:** [storeit-livid.vercel.app](https://storeit-livid.vercel.app)

---

## Features

- **Email & Password Authentication** — Sign up and sign in powered by Supabase Auth with automatic `public.users` profile syncing via database trigger and cookie session refresh through Next.js `proxy.ts`.
- **Direct Browser-to-Supabase Uploads (up to 50 MB)** — Drag-and-drop file uploader (`react-dropzone`) that mints single-use signed upload URLs (`createSignedUploadUrl`) and uploads straight from the browser to Supabase Storage (`uploadToSignedUrl`), avoiding serverless function payload limits.
- **Storage Analytics Dashboard** — Visual storage quota chart (`2 GB` allocation) with category breakdowns for **Documents**, **Images**, **Media** (video/audio), and **Others**, plus recent uploads.
- **File Management & Sharing** — Rename files, inspect metadata (format, size, owner, last edited), share files with other users by email, download files, and delete files (cleaning up both Postgres metadata and Storage objects).
- **Debounced Search & Sorting** — Instant case-insensitive filename search and sorting by created date, name (A–Z / Z–A), and size.
- **Row Level Security (RLS)** — Postgres and Storage policies enforce that users can only modify or delete their own files while allowing read access to files shared with their email.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Server Actions, Turbopack), React 19, TypeScript
- **Backend & Storage:** Supabase Auth, Supabase Postgres, Supabase Storage (`@supabase/supabase-js`, `@supabase/ssr`)
- **UI & Forms:** Tailwind CSS, Radix UI, Lucide Icons, Recharts, React Hook Form, Zod, React Dropzone

---

## Project Structure

```text
├── app/
│   ├── (auth)/              # Sign-in and sign-up pages
│   ├── (root)/              # Authenticated dashboard & /[type] category views
│   ├── globals.css
│   └── layout.tsx
├── components/              # UI components (FileUploader, ActionDropdown, Search, Chart, etc.)
├── constants/               # Navigation items, dropdown actions, sort options, max file size
├── hooks/                   # Toast notification hook
├── lib/
│   ├── actions/             # Server Actions for auth (user.actions.ts) and files (file.actions.ts)
│   ├── supabase/            # Browser, server/admin, proxy clients, config, and row mappers
│   └── utils.ts             # File type detection, formatting, and Supabase Storage URL helpers
├── supabase/
│   ├── README.md            # Quick Supabase setup guide
│   └── schema.sql           # Postgres tables, triggers, RLS policies, and Storage bucket setup
├── types/                   # Global TypeScript interfaces
├── next.config.ts           # Image remotePatterns & Server Action config
└── proxy.ts                 # Next.js 16 session refresh proxy
```

---

## Getting Started

### 1. Clone and install dependencies

```bash
git clone https://github.com/maitymohar/storeit.git
cd storeit
npm install
```

### 2. Set up Supabase

1. Create a new project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**. This creates:
   - `public.users` and `public.files` tables with indexes and `updated_at` triggers
   - `on_auth_user_created` trigger syncing `auth.users` → `public.users`
   - Row Level Security policies for owners and shared emails
   - The `files` Storage bucket and its access policies

### 3. Configure environment variables

Copy [`.env.example`](./.env.example) to `.env.local` (or `.env`) and fill in the values from **Project Settings → API Keys**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-sb_publishable_key
SUPABASE_SERVICE_ROLE_KEY=your-sb_secret_key
NEXT_PUBLIC_SUPABASE_BUCKET=files
```

> `NEXT_PUBLIC_SUPABASE_ANON_KEY` accepts both legacy `anon` keys and Supabase `sb_publishable_...` keys. `SUPABASE_SERVICE_ROLE_KEY` accepts both legacy `service_role` keys and `sb_secret_...` keys (server-only, never exposed to the browser).

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser, create an account, and start uploading files.

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server with Turbopack |
| `npm run build` | Build the production application |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |

---

## Deployment (Vercel)

1. Push the repository to GitHub and import it into [Vercel](https://vercel.com).
2. Add the four environment variables from `.env.example` in **Project Settings → Environment Variables** (mark `SUPABASE_SERVICE_ROLE_KEY` as **Sensitive**).
3. Deploy the project.
4. In your Supabase Dashboard under **Authentication → URL Configuration**, set **Site URL** to your production Vercel URL (e.g. `https://storeit-livid.vercel.app`).
