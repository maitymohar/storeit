-- StoreDrive Supabase Schema
-- Run this in your Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto;

-- 1. Public user profiles linked to auth.users
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  avatar text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Files metadata table
create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('document', 'image', 'video', 'audio', 'other')),
  name text not null,
  url text not null,
  extension text not null default '',
  size bigint not null default 0,
  owner_id uuid not null references public.users(id) on delete cascade,
  account_id uuid not null,
  users text[] not null default '{}',
  storage_path text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_files_owner_id on public.files(owner_id);
create index if not exists idx_files_users_gin on public.files using gin(users);
create index if not exists idx_files_type on public.files(type);
create index if not exists idx_files_created_at on public.files(created_at desc);

-- 3. Automatic updated_at maintenance
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_users_updated_at on public.users;
create trigger set_users_updated_at
  before update on public.users
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_files_updated_at on public.files;
create trigger set_files_updated_at
  before update on public.files
  for each row
  execute function public.set_updated_at();

-- 4. Sync new auth.users into public.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, full_name, email, avatar)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1)),
    new.email,
    coalesce(
      nullif(new.raw_user_meta_data->>'avatar', ''),
      'https://img.freepik.com/free-psd/3d-illustration-person-with-sunglasses_23-2149436188.jpg'
    )
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), public.users.full_name),
        avatar = coalesce(nullif(excluded.avatar, ''), public.users.avatar);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 5. Row Level Security (RLS)
alter table public.users enable row level security;
alter table public.files enable row level security;

drop policy if exists "Users can view own and shared file owner profiles" on public.users;
create policy "Users can view own and shared file owner profiles"
  on public.users
  for select
  to authenticated
  using (
    auth.uid() = id
    or exists (
      select 1
      from public.files f
      where f.owner_id = users.id
        and (
          f.owner_id = auth.uid()
          or (auth.jwt() ->> 'email') = any(f.users)
        )
    )
  );

drop policy if exists "Users can update own profile" on public.users;
create policy "Users can update own profile"
  on public.users
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can view own or shared files" on public.files;
create policy "Users can view own or shared files"
  on public.files
  for select
  to authenticated
  using (
    owner_id = auth.uid()
    or (auth.jwt() ->> 'email') = any(users)
  );

drop policy if exists "Users can upload own files" on public.files;
create policy "Users can upload own files"
  on public.files
  for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and account_id = auth.uid()
  );

drop policy if exists "Owners can update their files" on public.files;
create policy "Owners can update their files"
  on public.files
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Owners can delete their files" on public.files;
create policy "Owners can delete their files"
  on public.files
  for delete
  to authenticated
  using (owner_id = auth.uid());

-- 6. Storage bucket & policies
insert into storage.buckets (id, name, public)
values ('files', 'files', true)
on conflict (id) do update
  set public = true;

drop policy if exists "Public read access for files bucket" on storage.objects;
create policy "Public read access for files bucket"
  on storage.objects
  for select
  to public
  using (bucket_id = 'files');

drop policy if exists "Authenticated users can upload to own folder" on storage.objects;
create policy "Authenticated users can upload to own folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'files'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Authenticated users can delete own files" on storage.objects;
create policy "Authenticated users can delete own files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'files'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
