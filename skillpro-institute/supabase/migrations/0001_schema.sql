-- Skill Pro Institute of Technology — schema
-- Run in the Supabase SQL editor, or with `supabase db push`.

create extension if not exists pgcrypto;

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- 1. profiles: one row per admin user; role drives permissions ---------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role text not null check (role in ('owner', 'editor')),
  created_at timestamptz not null default now()
);

-- 2. site settings (single validated JSON document, row id is always 1) -----------------
create table public.site_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

-- 3. categories ---------------------------------------------------------------------------
create table public.course_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text not null default '',
  image_path text,
  image_alt text,
  display_order int not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. courses ------------------------------------------------------------------------------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  previous_slugs text[] not null default '{}',
  title text not null,
  summary text not null default '',
  description text not null default '',
  category_id uuid references public.course_categories (id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'published', 'unavailable', 'archived')),
  featured boolean not null default false,
  display_order int not null default 0,
  cover_path text, cover_alt text, cover_caption text,
  trainer_name text, trainer_bio text,
  level text, duration text, delivery_mode text, languages text, eligibility text,
  audience text[] not null default '{}',
  outcomes text[] not null default '{}',
  tools text[] not null default '{}',
  certificate_info text,
  related_ids uuid[] not null default '{}',
  -- pricing
  price_mode text not null default 'enquire' check (price_mode in ('exact', 'starting', 'enquire', 'hidden')),
  price numeric(12, 2) check (price is null or price >= 0),
  original_price numeric(12, 2) check (original_price is null or original_price >= 0),
  currency text not null default 'INR',
  payment_info text,
  offer_start date, offer_end date,
  price_note text,
  price_reviewed_at date, -- internal
  -- syllabus media
  infographic_path text, infographic_alt text, infographic_caption text,
  syllabus_pdf_path text,
  -- SEO
  seo_title text, seo_description text, canonical_url text,
  og_image_path text, og_image_alt text,
  focus_topic text, -- internal editorial guidance
  noindex boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create index courses_status_idx on public.courses (status, display_order);
create index courses_category_idx on public.courses (category_id);

-- 5/6. syllabus ---------------------------------------------------------------------------
create table public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null,
  description text,
  duration text,
  position int not null default 0
);
create index course_modules_course_idx on public.course_modules (course_id, position);

create table public.course_topics (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules (id) on delete cascade,
  title text not null,
  position int not null default 0
);
create index course_topics_module_idx on public.course_topics (module_id, position);

-- 7/8. FAQs ---------------------------------------------------------------------------------
create table public.course_faqs (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  question text not null,
  answer text not null,
  position int not null default 0
);
create index course_faqs_course_idx on public.course_faqs (course_id, position);

create table public.general_faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  published boolean not null default true,
  position int not null default 0
);

-- 9. media ----------------------------------------------------------------------------------
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  kind text not null check (kind in ('image', 'pdf')),
  mime text not null,
  size_bytes int not null,
  alt text,
  caption text,
  course_id uuid references public.courses (id) on delete set null,
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- 10. enquiries ----------------------------------------------------------------------------
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  course_id uuid references public.courses (id) on delete set null,
  course_title text,
  contact_method text not null check (contact_method in ('phone', 'whatsapp', 'email')),
  message text,
  consent_at timestamptz not null,
  status text not null default 'new' check (status in ('new', 'contacted', 'follow-up', 'closed')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index enquiries_status_idx on public.enquiries (status, created_at desc);

-- 11. audit log ----------------------------------------------------------------------------
create table public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  actor_email text,
  action text not null,
  entity text not null,
  entity_id text,
  summary text,
  created_at timestamptz not null default now()
);

create trigger courses_touch before update on public.courses for each row execute function public.touch_updated_at();
create trigger categories_touch before update on public.course_categories for each row execute function public.touch_updated_at();
create trigger enquiries_touch before update on public.enquiries for each row execute function public.touch_updated_at();
