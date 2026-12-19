-- Run this in the Supabase SQL editor. It is safe to run again, and safe to run
-- on a project that already has the schema from the challenge page.

-- 1. Tables, as given in the challenge.

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  title varchar(255) not null,
  description text,
  price decimal(10, 2) not null,
  category varchar(100) not null,
  seller_email varchar(255) not null,
  image_url text,
  location varchar(255) default 'Palo Alto, CA',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings (id) on delete cascade,
  buyer_email varchar(255) not null,
  seller_email varchar(255) not null,
  message text not null,
  created_at timestamptz default now()
);

create index if not exists idx_listings_category on public.listings (category);
create index if not exists idx_listings_created_at on public.listings (created_at desc);
create index if not exists idx_messages_listing_id on public.messages (listing_id);
create index if not exists idx_messages_seller on public.messages (lower(seller_email), created_at desc);

create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists update_listings_updated_at on public.listings;
create trigger update_listings_updated_at before update on public.listings
  for each row execute function public.update_updated_at_column();

-- 2. Limits, so the database refuses anything the forms wouldn't send.

alter table public.messages alter column listing_id set not null;

alter table public.listings drop constraint if exists listings_valid;
alter table public.listings add constraint listings_valid check (
  char_length(title) <= 100 and title ~ '\S'
  and description is not null and char_length(description) <= 2000 and description ~ '\S'
  and price >= 0
  and seller_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  and (location is null or (char_length(location) <= 80 and location ~ '\S'))
  and image_url is not null
  and image_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/listing-images/[0-9a-f-]{36}\.jpg$'
  -- Keep this list in step with lib/categories.ts.
  and category in (
    'vehicles', 'property-rentals', 'apparel', 'classifieds', 'electronics',
    'entertainment', 'family', 'free-stuff', 'garden-outdoor', 'hobbies',
    'home-goods', 'home-improvement', 'home-sales', 'musical-instruments',
    'office-supplies', 'pet-supplies', 'sporting-goods', 'toys-games',
    'buy-and-sell-groups'
  )
) not valid;

alter table public.messages drop constraint if exists messages_valid;
alter table public.messages add constraint messages_valid check (
  buyer_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  and char_length(message) <= 1000 and message ~ '\S'
) not valid;

-- Fills in the seller's address from the listing, so a sender can't choose who
-- receives a message, and stops one seller being flooded.
create or replace function public.prepare_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select l.seller_email into new.seller_email
  from public.listings l
  where l.id = new.listing_id;

  if not found then
    raise exception 'Listing not found' using errcode = 'foreign_key_violation';
  end if;

  if (
    select count(*) from public.messages m
    where lower(m.seller_email) = lower(new.seller_email)
      and m.created_at > now() - interval '1 hour'
  ) >= 20 then
    -- PostgREST turns PT429 into an HTTP 429 response.
    raise exception 'Too many messages to this seller' using errcode = 'PT429';
  end if;

  return new;
end;
$$;

revoke all on function public.prepare_message() from public, anon, authenticated;

drop trigger if exists prepare_message on public.messages;
create trigger prepare_message before insert on public.messages
  for each row execute function public.prepare_message();

-- 3. Access. Anyone can read listings, but only a signed-in seller can add one,
-- under their own email. Visitors can send messages but never read them, and
-- nothing lets them edit or delete either. The challenge's version lets anyone
-- read every message along with the buyer's email address.

alter table public.listings enable row level security;
alter table public.messages enable row level security;

revoke all on public.listings, public.messages from anon, authenticated;
grant select on public.listings to anon, authenticated;
grant insert (title, description, price, category, seller_email, image_url, location)
  on public.listings to authenticated;
grant insert (listing_id, buyer_email, message) on public.messages to anon, authenticated;

drop policy if exists "Users can update their own listings" on public.listings;
drop policy if exists "Anyone can view messages" on public.messages;

drop policy if exists "Anyone can view listings" on public.listings;
create policy "Anyone can view listings" on public.listings
  for select to anon, authenticated using (true);

drop policy if exists "Anyone can create listings" on public.listings;
drop policy if exists "Sellers can create their own listings" on public.listings;
create policy "Sellers can create their own listings" on public.listings
  for insert to authenticated
  with check (lower(seller_email) = lower((select auth.jwt() ->> 'email')));

drop policy if exists "Anyone can create messages" on public.messages;
create policy "Anyone can create messages" on public.messages
  for insert to anon, authenticated with check (true);

-- 4. Photos: a public bucket. The browser converts every photo to JPEG first.
-- Public files open by URL without a select policy, which would only let people
-- list everything in the bucket.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 5242880, array['image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can view listing images" on storage.objects;
drop policy if exists "Anyone can upload listing images" on storage.objects;
drop policy if exists "Signed-in users can upload listing images" on storage.objects;
create policy "Signed-in users can upload listing images" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-images'
    and name ~ '^[0-9a-f-]{36}\.jpg$'
  );

-- 5. Payments. Only the server, with its secret key, reads or writes these two
-- tables. Visitors can see `sold_at`, but can't set it: their insert grant above
-- names the columns they may fill in.

alter table public.listings add column if not exists sold_at timestamptz;

create index if not exists idx_listings_seller on public.listings (lower(seller_email));

create table if not exists public.sellers (
  id uuid primary key default gen_random_uuid(),
  email varchar(255) not null unique check (email = lower(email)),
  stripe_account_id text not null unique,
  charges_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  -- One order per checkout, however many times Stripe sends the same event.
  stripe_session_id text not null unique,
  stripe_payment_intent_id text not null,
  stripe_account_id text not null,
  -- Kept without its listing if the listing is deleted, so the title is copied.
  listing_id uuid references public.listings (id) on delete set null,
  listing_title text not null,
  seller_email varchar(255) not null,
  buyer_email varchar(255),
  amount_cents integer not null check (amount_cents > 0),
  fee_cents integer not null check (fee_cents >= 0),
  currency text not null,
  -- refund_due: paid for something already sold, and the refund hasn't gone through yet.
  status text not null check (status in ('paid', 'refund_due', 'refunded')),
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_listing on public.orders (listing_id);

-- The account that was signed in at checkout, or null for a guest. Purchases go
-- by this and not by buyer_email, because sign-up doesn't confirm emails.
alter table public.orders add column if not exists buyer_id uuid;
create index if not exists idx_orders_buyer on public.orders (buyer_id);

alter table public.sellers enable row level security;
alter table public.orders enable row level security;

revoke all on public.sellers, public.orders from anon, authenticated;
grant select, insert, update on public.sellers, public.orders to service_role;
grant select, update on public.listings to service_role;

-- Saves a paid checkout and marks its listing sold, together or not at all.
-- Returns the order's status, or 'ignored' if the payment didn't go to the
-- listing's own seller. Sellers control their Stripe accounts, so one could
-- otherwise create a payment that names somebody else's listing.
create or replace function public.record_order(
  p_session_id text,
  p_payment_intent_id text,
  p_account_id text,
  p_listing_id uuid,
  p_buyer_email text,
  p_amount_cents integer,
  p_fee_cents integer,
  p_currency text
)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_seller public.sellers;
  v_listing public.listings;
  v_status text;
begin
  select * into v_seller from public.sellers s where s.stripe_account_id = p_account_id;
  if not found then
    return 'ignored';
  end if;

  -- Locks the listing, so two payments for it are handled one after the other.
  select * into v_listing from public.listings l where l.id = p_listing_id for update;
  if found and lower(v_listing.seller_email) <> v_seller.email then
    return 'ignored';
  end if;

  select o.status into v_status from public.orders o where o.stripe_session_id = p_session_id;
  if found then
    return v_status;
  end if;

  -- A listing that is sold, or has been deleted, can't be handed over.
  v_status := case
    when v_listing.id is not null and v_listing.sold_at is null then 'paid'
    else 'refund_due'
  end;

  insert into public.orders (
    stripe_session_id, stripe_payment_intent_id, stripe_account_id, listing_id,
    listing_title, seller_email, buyer_email, amount_cents, fee_cents, currency, status
  ) values (
    p_session_id, p_payment_intent_id, p_account_id, v_listing.id,
    coalesce(v_listing.title, 'Deleted listing'), v_seller.email, p_buyer_email,
    p_amount_cents, p_fee_cents, p_currency, v_status
  );

  if v_status = 'paid' then
    update public.listings set sold_at = now() where id = v_listing.id;
  end if;

  return v_status;
end;
$$;

revoke all on function public.record_order(text, text, text, uuid, text, integer, integer, text)
  from public, anon, authenticated;
grant execute on function public.record_order(text, text, text, uuid, text, integer, integer, text)
  to service_role;

-- 6. Profiles. Supabase Auth signs people in with a password or an emailed link,
-- and keeps their email and sign-up date. This adds the name and location they choose.
-- Each person can read and change only their own.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name varchar(80) check (name is null or name ~ '\S'),
  location varchar(80) check (location is null or location ~ '\S'),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
-- Saving uses an upsert, which writes `id` again, so it needs update on `id`.
-- The policies below stop anyone changing it to somebody else's.
grant select, insert (id, name, location), update (id, name, location)
  on public.profiles to authenticated;

drop policy if exists "People can read their own profile" on public.profiles;
create policy "People can read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "People can create their own profile" on public.profiles;
create policy "People can create their own profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));

drop policy if exists "People can update their own profile" on public.profiles;
create policy "People can update their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
