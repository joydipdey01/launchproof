# LaunchProof: run on your laptop (step by step)

1. Install **Node.js 18 or newer** from https://nodejs.org (LTS). Restart your terminal after installing.
2. **Supabase** (supabase.com): create a project, then SQL Editor > New query:
   - paste all of `supabase/schema.sql` > Run
   - open `supabase/admin.sql`, replace the three `CHANGE-ME` values with YOUR admin ID (4+ chars), admin password (12+) and admin key (6+). Write them down. Paste > Run
3. Supabase > Project Settings > API: copy Project URL, anon key, service_role key into `.env.local` (replace the FILL-ME lines).
4. **Email codes (important):** follow EMAIL-SETUP.md (paste the 4 ready templates from `supabase/email-templates/`, including **Magic Link**, and set up Gmail SMTP so mails do not go to spam).
   Then Authentication > URL Configuration: Site URL `http://localhost:3000`, Redirect URL `http://localhost:3000/auth/callback`.
   (Keep "Confirm email" ON so every account is verified by a code.)
5. Groq: console.groq.com > API Keys > Create, paste into `GROQ_API_KEY` in `.env.local`. The AI model is fixed to `openai/gpt-oss-120b` in the code, so no default model is ever used.
6. Start:
   - Windows: double-click `start.bat`
   - Mac/Linux: `./start.sh`
   The first run installs packages (a few minutes). Then open http://localhost:3000
7. Test: sign up as Founder and list a safe product; sign up as Buyer (another browser or private window) and pre-book; Founder updates the order status. Press and hold an empty spot for 3 seconds and enter admin ID + password + key.

Notes
- `.env.local` holds secrets. Never share it or upload it to GitHub (use the other zip for GitHub/Vercel).
- No payment integration exists. The buyer pays the seller directly on delivery.
- To stop: press Ctrl+C in the terminal.
- If the AI says "Too many questions" or the admin login says "Too many attempts" right away, your Supabase keys are wrong. Run `npm run doctor`: it tells you exactly which value to fix. Restart `npm run dev` after editing `.env.local`.

IMPORTANT if you already ran an older schema.sql: run the NEW supabase/schema.sql again (it is safe to re-run). It adds the table permissions and creates missing profiles, which fixes "Account setup incomplete". You do NOT need to re-run admin.sql.
