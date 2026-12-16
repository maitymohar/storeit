# Supabase Setup Guide

## 1. Create a Supabase Project
1. Open the [Supabase Dashboard](https://supabase.com/dashboard) and click **New project**.
2. Choose an organization, enter a project name, set a database password, pick a region, and click **Create new project**.

## 2. Run the Database & Storage Schema
1. Open **SQL Editor → New query** in your Supabase project.
2. Paste and run the contents of [schema.sql](./schema.sql):
   - Creates `public.users` and `public.files` tables with indexes and RLS policies.
   - Adds the `on_auth_user_created` trigger so new sign-ups automatically create a `public.users` profile.
   - Creates the public `files` storage bucket and storage policies.

## 3. Configure Environment Variables
Copy [`.env.example`](../.env.example) to `.env` (or `.env.local`) and fill in the keys from **Project Settings → API**:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_SUPABASE_BUCKET=files
```

## 4. Run the App
```bash
npm run dev
```
Open `http://localhost:3000`, create an account with your name, email, and password (6+ characters), and start uploading files. No custom SMTP or email template edits are required.
