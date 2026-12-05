# Security notes (LaunchProof)

**Admin panel**
- Sign-in needs Admin ID + password + key. All three are bcrypt-hashed in the database and checked on the server only.
- One generic error message; failed and successful logins are written to the audit log.
- 6 attempts / 15 min per IP (plus a global cap). Cookie: HttpOnly, SameSite=Strict, Secure, `__Host-` prefix in production, 2-hour life.
- Changing ID / password / key needs the current password and instantly invalidates every existing admin session.
- Every admin API checks the session AND the request origin. Responses are never cached.

**Accounts**
- Sign-up is verified by a one-time email code (no clickable links). Log-in is email + password, with "Forgot password?" (emailed code, then a new password). Passwords: 8+ characters with a letter and a number, confirm field, show/hide eye.
- Logged-in users are sent straight to the dashboard from the login/sign-up pages; after log-in/log-out the site does a full reload so no stale page or cached redirect is shown. Dashboard and auth pages are never cached.
- Auth cookies are Secure in production. Every API write (POST/PATCH/DELETE) is rejected if its Origin is not this site (CSRF defence).
- Row Level Security on every table; users cannot change their own role, ban status or warnings; orders and prices are created only by the server.

**Data & uploads**
- Notifications: users can only mark their own as read. Photos: only active founders, only into their own folder, images/3 MB. Comment spam is rate-limited. `public_profiles` hides phone, address and ban flag.

**AI**
- The assistant never reveals its model or vendor (system rule + local answer to such questions + reply filter). Only `openai/gpt-oss-120b` (hard-coded in `src/lib/groq.ts`), reasoning hidden, server-side only, rate-limited, listing review fails closed. The chat renders replies as plain React text (no HTML injection).

**Web**
- CSP, HSTS, X-Frame-Options DENY, COOP, nosniff, strict Referrer-Policy, Permissions-Policy; `/api/*` is no-store and noindex.

**Your responsibilities**
- Never commit `.env*` or an `admin.sql` containing your real values. Use a custom SMTP provider for email codes. Run `npm audit` before each release. Rotate keys if they were ever shared.
- Accepted limits: CSP must allow inline scripts (Next.js default); the delivery distance typed by a buyer is trusted when GPS is not shared; AI does not scan photos.

**Added in this version**
- AI chat: visitors without an account get 2 free questions (enforced on the server per browser cookie, plus a per-network backstop); after that the API answers 401 and the chat shows Create account / Log in buttons. The business advisor needs a founder login. Logged-in users are limited per account (40/hour).
- Table privileges for the browser roles are now granted explicitly in schema.sql (required on new Supabase projects); RLS still decides every row.
- Votes, ratings and comments are only accepted on live (approved + active) products. Profile text fields have length limits.
- A rejected listing cannot be re-rolled through the AI check; only a listing stuck in "pending" (AI was down) can be re-checked.
- The admin login no longer has a global attempt cap (it could be used to lock the real admin out); the per-IP cap and the three bcrypt-hashed secrets remain.
- Admin cancelling an order returns the reserved stock.
