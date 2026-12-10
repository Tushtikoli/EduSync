@echo off
start "Backend" cmd /k "cd /d C:\EduSync\backend && uv run uvicorn app.main:app --reload --port 8000"
start "Frontend" cmd /k "cd /d C:\EduSync\frontend && npm run dev"
timeout /t 5 >nul
start http://localhost:5173
