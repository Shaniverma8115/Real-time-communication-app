@echo off
REM setup-env.bat
REM -----------------------------------------------------------------------
REM Creates server\.env and client\.env from their .env.example templates
REM IF they don't already exist. Safe to run multiple times — it will
REM NEVER overwrite an existing .env, so your real MongoDB URI and JWT
REM secret are never at risk of being wiped.
REM -----------------------------------------------------------------------

if not exist server\.env (
    copy server\.env.example server\.env
    echo Created server\.env  -- IMPORTANT: open it and fill in your real MONGO_URI and JWT_SECRET
) else (
    echo server\.env already exists, leaving it untouched.
)

if not exist client\.env (
    copy client\.env.example client\.env
    echo Created client\.env
) else (
    echo client\.env already exists, leaving it untouched.
)

echo.
pause
