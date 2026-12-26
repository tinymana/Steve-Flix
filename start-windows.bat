@echo off
title STEVE FLIX
cd /d "%~dp0"
where node >nul 2>nul || (echo Steve needs Node.js 22 or newer. Get it from https://nodejs.org then run this again. & pause & exit /b 1)
if not exist node_modules (echo First run: fetching parts... & call npm install || (pause & exit /b 1))
echo Opening the bathroom door...
call npm run dev
pause
