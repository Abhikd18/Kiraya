-- Kiraya database setup
-- Run this in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to run again after changes (it only adds or replaces things, it never deletes your data).

-- 0. Users and admins --------------------------------------------------------
-- One profile per account, filled in automatically when someone signs up.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  name text,
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);

-- Name, role and mobile typed on the Sign up page arrive in raw_user_meta_data.
-- Anything invalid is dropped (never block a sign-up because of a profile detail).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text := m ->> 'role';
  v_phone text := m ->> 'phone';
begin
  if v_role is null or v_role not in ('tenant', 'student', 'owner', 'broker') then v_role := null; end if;
  if v_phone is null or v_phone !~ '^[0-9+ ]{10,15}$' then v_phone := null; end if;
  insert into public.profiles (id, email, name, role, phone)
  values (
    new.id,
    new.email,
    left(coalesce(m ->> 'full_name', m ->> 'name', split_part(new.email, '@', 1)), 80),
    v_role,
    v_phone
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Accounts that signed up before this table existed
insert into public.profiles (id, email, name, created_at)
select u.id, u.email, coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', split_part(u.email, '@', 1)), u.created_at
from auth.users u
on conflict (id) do nothing;

-- Super admins. Nobody can read or change this table from the app.
-- Make someone an admin in the SQL Editor:
--   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Details each user can edit on their "My profile" page
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists role text;
alter table public.profiles add column if not exists city text;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role is null or role in ('tenant', 'student', 'owner', 'broker'));
alter table public.profiles drop constraint if exists profiles_phone_check;
alter table public.profiles add constraint profiles_phone_check
  check (phone is null or phone ~ '^[0-9+ ]{10,15}$');
alter table public.profiles drop constraint if exists profiles_name_check;
alter table public.profiles add constraint profiles_name_check
  check (name is null or char_length(name) <= 80);

alter table public.profiles enable row level security;

drop policy if exists "Users see their own profile, admins see all" on public.profiles;
create policy "Users see their own profile, admins see all" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

drop policy if exists "Admins can block users" on public.profiles;
create policy "Admins can block users" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users edit their own profile" on public.profiles;
create policy "Users edit their own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Users can't unblock themselves or change their login email here; only admins can change "blocked".
create or replace function public.protect_profile_fields()
returns trigger language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') and not public.is_admin() then
    new.blocked := old.blocked;
    new.email := old.email;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;

drop trigger if exists protect_profile_fields on public.profiles;
create trigger protect_profile_fields before update on public.profiles
for each row execute function public.protect_profile_fields();

-- 1. Listings ---------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  owner_name text not null,
  posted_by text not null default 'owner' check (posted_by in ('owner', 'broker')),
  type text not null check (type in ('flat', 'independent-floor', 'house', 'pg', 'room', 'shared-room')),
  title text not null check (char_length(title) between 10 and 120),
  description text default '',
  city text not null,
  locality text not null,
  landmark text,
  address text,
  lat double precision not null,
  lng double precision not null,
  bhk int not null default 1,
  bathrooms int not null default 1,
  area_sqft int,
  floor int,
  total_floors int,
  furnishing text not null default 'unfurnished',
  furnishing_items text[] not null default '{}',
  amenities text[] not null default '{}',
  tenant_preference text[] not null default '{any}',
  veg_only boolean not null default false,
  pets_allowed boolean not null default false,
  rent int not null check (rent > 0),
  deposit int not null default 0,
  maintenance int not null default 0,
  electricity text not null default 'per-unit',
  negotiable boolean not null default true,
  available_from date not null default current_date,
  photos text[] not null default '{}',
  pg jsonb,
  house_rules text[] not null default '{}',
  verified boolean not null default false,
  status text not null default 'live' check (status in ('live', 'pending', 'rented', 'paused', 'expired')),
  views int not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);

create index if not exists listings_search_idx on public.listings (status, city, type, rent);
create index if not exists listings_owner_idx on public.listings (owner_id);

-- Brokers must say what they charge tenants (e.g. "1 month's rent"); it is shown on the listing
alter table public.listings add column if not exists broker_fee text;
alter table public.listings drop constraint if exists listings_broker_fee_check;
alter table public.listings add constraint listings_broker_fee_check
  check (broker_fee is null or char_length(broker_fee) <= 100);

-- Older listings saved with only a sector number ("22") get the full name ("Sector 22")
update public.listings
set title = case when char_length(title) <= 113
                 then regexp_replace(title, ' in ' || locality || '$', ' in Sector ' || upper(locality))
                 else title end,
    locality = 'Sector ' || upper(locality)
where city in ('Chandigarh', 'Mohali', 'Panchkula') and locality ~ '^[0-9]{1,3}[A-Da-d]?$';

-- Owners can't mark their own listing as verified or change view counts.
-- Only app users (anon / authenticated) who are not admins are limited; admins, the Supabase dashboard,
-- the service role and increment_listing_views (which runs as the table owner) can change these fields.
create or replace function public.protect_listing_fields()
returns trigger language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verified := false;
      new.views := 0;
    else
      new.verified := old.verified;
      new.views := old.views;
      new.owner_id := old.owner_id;
    end if;
    -- A listing stays up for at most 30 days at a time; owners renew it from the dashboard
    if tg_op = 'INSERT' or new.expires_at is distinct from old.expires_at then
      new.expires_at := least(coalesce(new.expires_at, now() + interval '30 days'), now() + interval '30 days');
    end if;
  end if;
  -- Brokers must state their fee. Checked when a listing is posted or its broker details change,
  -- so older broker listings without a fee can still be paused, renewed or marked rented.
  if new.posted_by <> 'broker' then
    new.broker_fee := null;
  elsif coalesce(btrim(new.broker_fee), '') = ''
    and (tg_op = 'INSERT' or new.posted_by is distinct from old.posted_by or new.broker_fee is distinct from old.broker_fee) then
    raise exception 'Brokers must state their fee' using errcode = '23514', hint = 'broker_fee';
  end if;
  return new;
end $$;

drop trigger if exists protect_listing_fields on public.listings;
create trigger protect_listing_fields before insert or update on public.listings
for each row execute function public.protect_listing_fields();

alter table public.listings enable row level security;

-- The full address (house number) is private: the app can write it but never read it back.
-- Every column except "address" is readable; the app selects these columns explicitly.
revoke select on public.listings from anon, authenticated;
grant select (
  id, owner_id, owner_name, posted_by, type, title, description, city, locality, landmark, lat, lng,
  bhk, bathrooms, area_sqft, floor, total_floors, furnishing, furnishing_items, amenities,
  tenant_preference, veg_only, pets_allowed, rent, deposit, maintenance, electricity, negotiable,
  available_from, photos, pg, house_rules, verified, status, views, created_at, expires_at, broker_fee
) on public.listings to anon, authenticated;

drop policy if exists "Anyone can see live listings" on public.listings;
create policy "Anyone can see live listings" on public.listings
  for select using ((status = 'live' and expires_at > now()) or owner_id = auth.uid() or public.is_admin());

-- Blocked users can't post
drop policy if exists "Logged-in users can add listings" on public.listings;
create policy "Logged-in users can add listings" on public.listings
  for insert to authenticated with check (
    owner_id = auth.uid()
    and not exists (select 1 from public.profiles p where p.id = auth.uid() and p.blocked)
  );

drop policy if exists "Admins can edit any listing" on public.listings;
create policy "Admins can edit any listing" on public.listings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete any listing" on public.listings;
create policy "Admins can delete any listing" on public.listings
  for delete to authenticated using (public.is_admin());

-- Blocked users can't edit (so they can't put their paused listings back up); they can still delete them
drop policy if exists "Owners can edit their listings" on public.listings;
create policy "Owners can edit their listings" on public.listings
  for update to authenticated
  using (owner_id = auth.uid() and not exists (select 1 from public.profiles p where p.id = auth.uid() and p.blocked))
  with check (owner_id = auth.uid());

drop policy if exists "Owners can delete their listings" on public.listings;
create policy "Owners can delete their listings" on public.listings
  for delete to authenticated using (owner_id = auth.uid());

-- View counter (callable by anyone, only increases views by 1).
-- Visits by the listing's owner or an admin don't count, and only live listings are counted.
create or replace function public.increment_listing_views(listing_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.listings set views = views + 1
  where id = listing_id
    and status = 'live'
    and owner_id is distinct from auth.uid()
    and not public.is_admin();
$$;

-- 2. Owner phone numbers (only logged-in users can read them) --------------
create table if not exists public.listing_contacts (
  listing_id uuid primary key references public.listings (id) on delete cascade,
  phone text not null check (phone ~ '^[0-9+ ]{10,15}$')
);

alter table public.listing_contacts enable row level security;

drop policy if exists "Logged-in users can see phone numbers" on public.listing_contacts;
create policy "Logged-in users can see phone numbers" on public.listing_contacts
  for select to authenticated using (true);

drop policy if exists "Owners add their phone" on public.listing_contacts;
create policy "Owners add their phone" on public.listing_contacts
  for insert to authenticated with check (
    exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid())
  );

drop policy if exists "Owners update their phone" on public.listing_contacts;
create policy "Owners update their phone" on public.listing_contacts
  for update to authenticated using (
    exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid())
  );

-- Admins can fix the phone number when they edit any listing
drop policy if exists "Admins manage phones" on public.listing_contacts;
create policy "Admins manage phones" on public.listing_contacts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 3. Reports (fake / already rented / broker) -------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  reporter_id uuid default auth.uid(),
  reason text not null check (char_length(reason) <= 300),
  status text not null default 'open',
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

drop policy if exists "Anyone can report a listing" on public.reports;
create policy "Anyone can report a listing" on public.reports
  for insert to anon, authenticated with check (true);
-- Only admins can read reports (in /admin, or in the Supabase dashboard).
drop policy if exists "Admins can see reports" on public.reports;
create policy "Admins can see reports" on public.reports
  for select to authenticated using (public.is_admin());

drop policy if exists "Admins can resolve reports" on public.reports;
create policy "Admins can resolve reports" on public.reports
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete reports" on public.reports;
create policy "Admins can delete reports" on public.reports
  for delete to authenticated using (public.is_admin());

-- 4. Photo storage ----------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('listing-photos', 'listing-photos', true)
on conflict (id) do nothing;

drop policy if exists "Anyone can view listing photos" on storage.objects;
create policy "Anyone can view listing photos" on storage.objects
  for select using (bucket_id = 'listing-photos');

drop policy if exists "Users upload to their own folder" on storage.objects;
create policy "Users upload to their own folder" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete their own photos" on storage.objects;
create policy "Users delete their own photos" on storage.objects
  for delete to authenticated using (
    bucket_id = 'listing-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- 5. Saved homes (kept on the account, so they show on every device) ---------
create table if not exists public.saved_listings (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

alter table public.saved_listings enable row level security;

drop policy if exists "Users see their saved homes" on public.saved_listings;
create policy "Users see their saved homes" on public.saved_listings
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "Users save homes" on public.saved_listings;
create policy "Users save homes" on public.saved_listings
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "Users remove saved homes" on public.saved_listings;
create policy "Users remove saved homes" on public.saved_listings
  for delete to authenticated using (user_id = auth.uid());

-- 6. Alerts: email people when a matching home is posted ---------------------
-- Emails go out through Resend (see README "Home alerts"). Until the Resend key is added to the
-- Vault, alerts are saved but no email is sent. A failed email never stops a listing from posting.
create table if not exists public.listing_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  city text check (city is null or city in ('Chandigarh', 'Mohali', 'Panchkula', 'Zirakpur', 'Kharar', 'New Chandigarh')),
  type text check (type is null or type in ('flat', 'independent-floor', 'house', 'pg', 'room', 'shared-room')),
  max_rent int check (max_rent is null or max_rent > 0),
  token uuid not null default gen_random_uuid() unique, -- for the "stop this alert" link in emails
  created_at timestamptz not null default now()
);
-- null city / type / budget = any
create unique index if not exists listing_alerts_unique_idx
  on public.listing_alerts (user_id, coalesce(city, ''), coalesce(type, ''), coalesce(max_rent, 0));

alter table public.listing_alerts enable row level security;

drop policy if exists "Users see their alerts" on public.listing_alerts;
create policy "Users see their alerts" on public.listing_alerts
  for select to authenticated using (user_id = auth.uid());

-- Up to 10 alerts per person
drop policy if exists "Users add alerts" on public.listing_alerts;
create policy "Users add alerts" on public.listing_alerts
  for insert to authenticated with check (
    user_id = auth.uid()
    and (select count(*) from public.listing_alerts a where a.user_id = auth.uid()) < 10
  );

drop policy if exists "Users remove alerts" on public.listing_alerts;
create policy "Users remove alerts" on public.listing_alerts
  for delete to authenticated using (user_id = auth.uid());

-- The "Stop this alert" link in an email works without logging in
create or replace function public.unsubscribe_alert(alert_token uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  n int;
begin
  delete from public.listing_alerts where token = alert_token;
  get diagnostics n = row_count;
  return n > 0;
end $$;

create or replace function public.html_escape(t text)
returns text language sql immutable as $$
  select replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;');
$$;

-- pg_net lets the database call Resend's API (free on Supabase)
do $$
begin
  create extension if not exists pg_net with schema extensions;
exception when others then
  raise notice 'pg_net could not be turned on (%). Turn it on in Database -> Extensions for alert emails.', sqlerrm;
end $$;

create or replace function public.send_listing_alerts()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  site constant text := 'https://kiraya.live';
  api_key text;
  batch jsonb;
  rent_text text := '₹' || to_char(new.rent, 'FM99,99,99,999');
  photo text := new.photos[1];
begin
  if new.status <> 'live' then
    return new;
  end if;
  begin
    select decrypted_secret into api_key from vault.decrypted_secrets where name = 'resend_api_key' limit 1;
    if api_key is null then
      return new;
    end if;

    -- One email per person (even if several of their alerts match), never to the person who posted it
    select jsonb_agg(jsonb_build_object(
      'from', 'Kiraya <alerts@kiraya.live>',
      'to', jsonb_build_array(m.email),
      'subject', 'New on Kiraya: ' || left(new.title, 70) || ' – ' || rent_text || '/month',
      'headers', jsonb_build_object('List-Unsubscribe', '<' || site || '/alerts?unsubscribe=' || m.token || '>'),
      'html',
        '<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#1c1917">'
        || '<p style="margin:0;color:#ea580c;font-weight:bold">New home on Kiraya</p>'
        || case when photo like 'https://%' then '<img src="' || public.html_escape(photo) || '" alt="" style="width:100%;max-height:280px;object-fit:cover;border-radius:12px;margin-top:12px">' else '' end
        || '<h2 style="margin:12px 0 4px">' || public.html_escape(new.title) || '</h2>'
        || '<p style="margin:0 0 16px;color:#57534e">' || public.html_escape(new.locality || ', ' || new.city)
        || ' · <strong>' || rent_text || '</strong>/month</p>'
        || '<p><a href="' || site || '/property/' || new.id || '" style="display:inline-block;background:#ea580c;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">See the home</a></p>'
        || '<p style="color:#78716c;font-size:13px;margin-top:24px">You get this because you asked Kiraya to alert you about new homes. '
        || '<a href="' || site || '/alerts?unsubscribe=' || m.token || '" style="color:#78716c">Stop this alert</a> · '
        || '<a href="' || site || '/alerts" style="color:#78716c">Manage alerts</a></p>'
        || '</div>'
    ))
    into batch
    from (
      select distinct on (a.user_id) a.token, u.email
      from public.listing_alerts a
      join auth.users u on u.id = a.user_id
      where (a.city is null or a.city = new.city)
        and (a.type is null or a.type = new.type)
        and (a.max_rent is null or new.rent <= a.max_rent)
        and a.user_id <> new.owner_id
        and u.email is not null
      order by a.user_id, a.created_at
      limit 100 -- Resend sends up to 100 emails per request
    ) m;

    if batch is not null then
      perform net.http_post(
        url := 'https://api.resend.com/emails/batch',
        body := batch,
        headers := jsonb_build_object('Authorization', 'Bearer ' || api_key, 'Content-Type', 'application/json')
      );
    end if;
  exception when others then
    raise warning 'Kiraya alert emails failed: %', sqlerrm;
  end;
  return new;
end $$;

drop trigger if exists send_listing_alerts on public.listings;
create trigger send_listing_alerts after insert on public.listings
for each row execute function public.send_listing_alerts();

-- 7. Refresh the API ---------------------------------------------------------
-- Tell Supabase's API about new tables/columns right away (avoids "not found in the schema cache" errors)
notify pgrst, 'reload schema';
