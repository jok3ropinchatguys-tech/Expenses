# Skill Pro Institute of Technology — website & admin CMS

Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · Vercel.

The public site reads **only** from the database (or, before Supabase is connected, from starter content in
`src/lib/seed.ts`). Fees, descriptions, syllabus, infographics, contact details and homepage text are edited in
the Admin panel at `/admin`.

## Run locally (no accounts needed)
```bash
npm install
npm run dev          # http://localhost:3000
```
With no Supabase variables the app runs in **local-dev mode**: data lives in `.data/store.json`, uploads in
`.data/uploads`, and the admin signs in with `admin@skillpro.local` / `skillpro-dev-123` (shown on the login page).
This shortcut is disabled whenever `NODE_ENV=production`.

Checks: `npm run lint` · `npm run typecheck` · `npm test` · `npm run build`

## Connect Supabase
1. Create a Supabase project. In **SQL editor** run `supabase/migrations/0001_schema.sql`, then `0002_rls_and_storage.sql`
   (or `supabase db push`). This creates tables, RLS policies and the public `media` storage bucket.
2. Copy URL, anon key and service-role key into `.env.local` (see `.env.example`).
3. **Create the first owner**: Supabase → Authentication → Users → *Add user* (email + password, auto-confirm).
   Then in SQL: 
   ```sql
   insert into public.profiles (id, email, role)
   select id, email, 'owner' from auth.users where email = 'you@example.com';
   ```
   Disable public sign-ups: Authentication → Providers → Email → turn **off** "Allow new users to sign up".
   There is no registration page in the app.
4. Optional: load the starter content `npm run seed:supabase` (needs the env vars; review content first).
5. Authentication → URL Configuration: add `https://<your-domain>/auth/callback` to redirect URLs (password reset).

**Add another admin later:** create the user in Supabase Auth (or *Invite user*), then insert a `profiles` row with
role `editor` (courses, categories, FAQs, enquiries) or `owner` (also site settings, enquiry delete/export).

## Deploy to Vercel
1. Push the repo, **Add New → Project**, set **Root Directory** to `skillpro-institute`.
2. Add the environment variables from `.env.example` for Production and Preview.
3. Deploy. Add your domain, then set `NEXT_PUBLIC_SITE_URL` to it and redeploy.
Without Supabase variables a production deploy serves the starter content read-only, admin sign-in is disabled and
enquiries are refused with an honest error — it never pretends to save.

## Security model
- Every admin page, action and route validates the session server-side (`src/lib/auth/session.ts`) and checks the
  role (`owner` / `editor`). RLS on every table mirrors those rules; anonymous users have **no** direct table access.
- Public pages read through `toPublicCourse`, which drops drafts and strips fee amounts for "enquire"/"hidden" modes.
- Uploads: type detected from file bytes, size limited, random filenames, admin-only.
- Enquiries: validated server-side, honeypot + in-memory rate limit (best-effort on serverless — also add a Vercel
  Firewall rate-limit rule for `/contact` and `/admin/login`), no contents logged.
- CSP and security headers in `next.config.ts`; `/admin` is `noindex` and disallowed in `robots.txt`.
- Privacy/retention: enquiries can be anonymised or (owner) deleted; CSV export is owner-only and audited. Back up via
  Supabase's backups; decide a retention period and state it in the privacy policy.

## Not implemented yet
- Email/WhatsApp notification of new enquiries (no pretend notifications; check `/admin/enquiries`).
- Analytics (add only after consent/legal review).
- The Supabase adapter and storage were written against the documented API but **not run against a live project** —
  test step 1–4 above on a staging project before launch.
- Upload progress bar (the form shows a saving state; server actions don't stream progress).

## SEO / measurement
Sitemap (`/sitemap.xml`, published pages only), `robots.txt`, canonical URLs, Open Graph, JSON-LD (Organization,
WebSite, Course, BreadcrumbList, FAQPage — only from visible content). After launch: verify the domain in Google
Search Console (DNS TXT), submit `/sitemap.xml`, inspect key URLs; do the same in Bing Webmaster Tools. See
`CONTENT_CHECKLIST.md` for what the institute must supply. Rankings cannot be guaranteed.
