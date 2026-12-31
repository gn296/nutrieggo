@echo off
rem Starts the Nutrieggo server and website, each in its own window. Close a window to stop it.
cd /d "%~dp0"
start "Nutrieggo server" cmd /k "cd /d backend && .venv\Scripts\python.exe -m uvicorn app.main:app --port 8000"
start "Nutrieggo website" cmd /k "cd /d frontend && npm run phone"
