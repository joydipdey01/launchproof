// LaunchProof setup check. Run: npm run doctor   (start.bat / start.sh run it automatically)
// Reads .env.local, finds the usual mistakes, and tests Supabase + Groq. Never prints your secrets.
import { readFileSync, existsSync } from "node:fs";

const file = existsSync(".env.local") ? ".env.local" : null;
const env = { ...process.env };
if (file) for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && !line.trim().startsWith("#")) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
let bad = 0;
const ok = (m) => console.log("  \x1b[32m✔\x1b[0m " + m);
const fail = (m) => { bad++; console.log("  \x1b[31m✘\x1b[0m " + m); };
const jwtRole = (k) => { try { return JSON.parse(Buffer.from(k.split(".")[1], "base64url").toString()).role; } catch { return null; } };

console.log("\nLaunchProof setup check\n");
if (!file) fail(".env.local not found. Copy .env.example to .env.local and fill it in.");
for (const k of ["NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "GROQ_API_KEY", "ADMIN_SESSION_SECRET"]) {
  if (!env[k] || /FILL-ME|your-|YOUR-|paste-/i.test(env[k])) fail(`${k} is missing or still a placeholder.`); else ok(`${k} is set`);
}
if (env.ADMIN_SESSION_SECRET && env.ADMIN_SESSION_SECRET.length < 32) fail("ADMIN_SESSION_SECRET must be at least 32 characters.");
const url = (env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
if (url && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) fail("NEXT_PUBLIC_SUPABASE_URL should look like https://xxxx.supabase.co (no /rest, no trailing path).");
const anonRole = env.NEXT_PUBLIC_SUPABASE_ANON_KEY && jwtRole(env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const srvRole = env.SUPABASE_SERVICE_ROLE_KEY && jwtRole(env.SUPABASE_SERVICE_ROLE_KEY);
if (srvRole === "anon") fail("SUPABASE_SERVICE_ROLE_KEY holds the ANON key. Paste the 'service_role' key instead (Supabase > Project Settings > API). This is what makes the AI say 'Too many questions'.");
else if (srvRole && srvRole !== "service_role") fail(`SUPABASE_SERVICE_ROLE_KEY has role "${srvRole}", expected service_role.`);
if (anonRole === "service_role") fail("NEXT_PUBLIC_SUPABASE_ANON_KEY holds the SERVICE key. Never expose it: paste the 'anon public' key there.");

async function run() {
  if (process.argv.includes("--static")) { console.log(bad ? `\n\x1b[31m${bad} problem(s) found. Fix them, then run again.\x1b[0m\n` : "\x1b[32mSettings look fine.\x1b[0m  (run `npm run doctor` for a full online test)\n"); process.exit(bad ? 1 : 0); }
  if (url && env.SUPABASE_SERVICE_ROLE_KEY && !bad) {
    try {
      const r = await fetch(`${url}/rest/v1/rpc/rate_limit_hit`, { method: "POST", headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_key: "doctor", p_max: 1000, p_window_seconds: 60 }) });
      if (r.ok) ok("Supabase reachable and schema.sql is installed (rate limiter works)");
      else { const t = await r.text(); fail(`Supabase rejected the rate-limit call (${r.status}). ${/not find|does not exist|PGRST202/i.test(t) ? "Run supabase/schema.sql in the SQL Editor." : /JWT|Invalid API key|apikey/i.test(t) ? "The service_role key is wrong." : t.slice(0, 160)}`); }
    } catch (e) { fail("Could not reach Supabase: " + e.message); }
    try {
      const r = await fetch(`${url}/rest/v1/admin_config?select=id&limit=1`, { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
      const j = r.ok ? await r.json() : null;
      if (j && j.length) ok("Admin login exists (admin.sql was run)"); else fail("Admin login not found. Run supabase/admin.sql (with your own ID / password / key) in the SQL Editor.");
    } catch { /* already reported */ }
  }
  if (env.GROQ_API_KEY && !/FILL-ME/.test(env.GROQ_API_KEY)) {
    try {
      const r = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${env.GROQ_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "openai/gpt-oss-120b", messages: [{ role: "user", content: "Reply with: ok" }], max_completion_tokens: 200, reasoning_effort: "low", include_reasoning: false }) });
      if (r.ok) ok("Groq works with openai/gpt-oss-120b"); else fail(`Groq returned ${r.status}: ${(await r.text()).slice(0, 160)}`);
    } catch (e) { fail("Could not reach Groq: " + e.message); }
  }
  console.log(bad ? `\n\x1b[31m${bad} problem(s) found. Fix them, then restart.\x1b[0m\n` : "\n\x1b[32mAll good.\x1b[0m\n");
  process.exit(bad ? 1 : 0);
}
run();
