@echo off
cd /d %~dp0
call npm install
call npx ng serve --host 0.0.0.0 --port 4200
pause
