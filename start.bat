@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Install it from https://nodejs.org then run this again. & pause & exit /b 1)
findstr /C:"FILL-ME" .env.local >nul && (echo Open .env.local and replace every FILL-ME with your real keys first. & pause & exit /b 1)
node scripts\doctor.mjs --static || (pause & exit /b 1)
if not exist node_modules (echo Installing packages, please wait... & call npm install)
echo Starting LaunchProof at http://localhost:3000
call npm run dev
