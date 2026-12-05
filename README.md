# LaunchProof

Pre-launch product validation and early-access marketplace. Team NexaForge.
Copyright © 2026 Joydip Dey. All rights reserved.

Stack: Next.js 14 (App Router) · TypeScript · Tailwind CSS · Supabase (Postgres, Auth, Storage, Realtime, Row Level Security) · Groq AI (**`openai/gpt-oss-120b` only**).
Languages: English (default), বাংলা, हिन्दी.
**There is no payment integration.** Buyers pre-book, the seller is notified, and the buyer pays the seller directly on delivery.

## Setup

1. `npm install`
2. Supabase > SQL Editor: run `supabase/schema.sql`, then `supabase/admin.sql`. Before running admin.sql, replace the three `CHANGE-ME` values (admin ID 4+ chars, admin password 12+, admin key 6+) **inside the SQL Editor only. Never commit real values to GitHub.**
3. Supabase > Authentication > URL Configuration: Site URL = your site address; add `YOUR_SITE/auth/callback` to Redirect URLs.
4. Copy `.env.example` to `.env.local` and fill it in.
5. `npm run doctor` (checks your keys, Supabase and Groq), then `npm run dev` (local) or deploy to Vercel.

## Email codes (OTP) and spam
Sign-up (and "Forgot password?") use a 6-digit emailed code; normal log-in is email + password. Copy-paste templates, Supabase settings and the fix for emails landing in spam are in **EMAIL-SETUP.md** and `supabase/email-templates/`. Do this once before launch.

## Environment variables

| Variable | Where to get it | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | your site address (`http://localhost:3000` locally) | no |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase > Project Settings > API > Project URL | no |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same page, anon public key | no |
| `SUPABASE_SERVICE_ROLE_KEY` | same page, service_role key | **yes** |
| `GROQ_API_KEY` | console.groq.com > API Keys | **yes** |
| `ADMIN_SESSION_SECRET` | any random 32+ character string | **yes** |

Only `NEXT_PUBLIC_*` values reach the browser. Everything else is read in server code only.

## Order flow
Pre-book (`POST /api/orders`) -> the database validates stock, delivery distance and prices, reserves stock and notifies seller, buyer and admin -> seller updates Packing / Processing / Out for delivery / Delivered (or declines) -> buyer confirms Received, rates, or reports a problem -> admin reviews reports (valid: seller terminated, fake: buyer terminated).
Anti-abuse: a buyer can hold at most 5 open pre-bookings; cancelling or declining returns the stock.

## Admin panel (hidden)
Press and hold any empty spot on any page for **3 seconds**, then enter **Admin ID + Admin password + Admin key** (all three are required; all are stored only as bcrypt hashes). The cookie is HttpOnly, signed, SameSite=Strict, lasts 2 hours, and 6 attempts per 15 minutes per IP are blocked. Change any of the three in Admin > Settings (needs the current password) or re-run `admin.sql` with new values.
Admin can: read every notification (listings, bookings, packing, delivery), approve / reject / remove / restore / delete listings, warn or terminate founders and buyers, see who pre-booked whose product and its delivery status, change delivery status, settle reports, and read the audit log.

## AI
All AI calls run on the server with **`openai/gpt-oss-120b` only**. The model name is hard-coded in `src/lib/groq.ts`, so no default or other model is ever called and there is no fallback:
- listing safety review (drugs, smoking, alcohol, weapons and other illegal items are rejected; a keyword filter runs first),
- founder business advisor, and the site guide chat.

## Security
- Row Level Security on every table; `audit_log`, `rate_limits`, `admin_config` have no policies, so the browser cannot read them.
- Orders are created only by the server; prices are computed in the database.
- Admin ID, password and key stored as bcrypt hashes and verified server-side (generic error, nothing reveals which one was wrong); rate limits on login, AI, listings and bookings.
- Security headers and a Content-Security-Policy in `next.config.mjs`.
- AI review fails closed. Product photos are not scanned by AI; the admin can review them.

## Limits
- Listing content cannot be edited after submission (stock and pause/resume can); relist so the AI re-checks it.
- Distance is straight-line when seller and buyer share GPS, otherwise the buyer-entered km is used.
- The legal pages are templates, not legal advice.

## Deploy on Vercel (from GitHub)
1. Push this folder to a **private** GitHub repo (`.env*` is git-ignored; do not add real keys to any file).
2. Vercel > Add New Project > import the repo (Framework: Next.js).
3. Vercel > Settings > Environment Variables: add all six variables from the table above. Generate `ADMIN_SESSION_SECRET` with `openssl rand -hex 32`. Set `NEXT_PUBLIC_SITE_URL` to your real https address.
4. Deploy. Then in Supabase > Authentication > URL Configuration set Site URL to your Vercel/domain URL and add `https://YOUR-DOMAIN/auth/callback` to Redirect URLs.
5. Run `schema.sql` and your edited `admin.sql` in the Supabase SQL Editor (never in the repo).

## Update note
Re-run `supabase/schema.sql` after updating (safe to re-run). It grants the table permissions that new Supabase projects require and repairs accounts that have no profile row ("Account setup incomplete"). AI chat for visitors without an account: 2 free questions, then Create account / Log in.

## What changed in this version
- **Live location** button (listing form and pre-booking): works on https or localhost, falls back to network location, shows clear errors, fills the area name automatically for founders, and calculates the buyer's distance to the seller.
- **Quantity** starts empty; the buyer types any number up to the stock.
- **Notifications** to the seller AND the admin panel for: ratings, "Interested" clicks, comments, and reports. Admin panel has a new **Ratings** tab (who rated whose product).
- **Cancel**: a buyer can cancel within 24 hours of booking until the order is delivered (stock is returned, seller is notified).
- **Delete listing**: founders can delete their own listing (blocked while orders are open; with order history it is hidden but kept, otherwise removed). Admin has **Delete permanently**, which also wipes the listing's orders, reports, ratings, comments and photos.
- **AI chat** only answers questions about using LaunchProof (and business advice for founders). Code, homework and everything else get a polite refusal.
- **Re-run `supabase/schema.sql`** in the Supabase SQL Editor after updating (safe to re-run).
- **Report photos**: when reporting a problem, the buyer can attach up to 3 photos (product / food). The admin sees them in Admin > Reports. Re-run `supabase/schema.sql` (adds the `reports.images` column and the `report-images` storage bucket).
