#!/usr/bin/env bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Install Node.js from https://nodejs.org first."; exit 1; }
grep -q "FILL-ME" .env.local && { echo "Open .env.local and replace every FILL-ME with your real keys first."; exit 1; }
node scripts/doctor.mjs --static || exit 1
[ -d node_modules ] || npm install
echo "Starting LaunchProof at http://localhost:3000"
npm run dev
