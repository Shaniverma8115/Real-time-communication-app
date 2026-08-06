@echo off
REM install.bat
REM -----------------------------------------------------------------------
REM Run this ONCE after unzipping a new version of the project (or after
REM pulling changes), instead of manually cd-ing into server/ and client/
REM and running npm install in each separately.
REM -----------------------------------------------------------------------

echo Installing backend dependencies...
cd server
call npm install
cd ..

echo Installing frontend dependencies...
cd client
call npm install
cd ..

echo.
echo Done! Run start.bat to launch both servers.
pause
