@echo off
title DepEd School CMS - Launcher
echo =========================================================================
echo            DepEd School CMS - UMINGAN DISTRICT II Portal
echo =========================================================================
echo.
echo Setting environment paths for .NET SDK and Node.js...
set "PATH=%LOCALAPPDATA%\Microsoft\dotnet;%LOCALAPPDATA%\Programs\nodejs;%PATH%"

echo Starting ASP.NET Core API on http://localhost:5109 ...
start "DepEd School CMS - Backend API" cmd /k "title DepEd API && cd /d "%~dp0DepEdSchoolCMS.Api" && dotnet run"

echo Waiting for API to initialize...
timeout /t 3 /nobreak >nul

echo Starting React + Vite Web Portal on http://localhost:5173 ...
start "DepEd School CMS - Frontend Web" cmd /k "title DepEd Web && cd /d "%~dp0DepEdSchoolCMS.Web" && npm run dev"

echo.
echo Opening browser...
timeout /t 3 /nobreak >nul
start http://localhost:5173

echo.
echo =========================================================================
echo Both Backend API and Web Portal are now running!
echo - Web Application:  http://localhost:5173
echo - API Documentation: http://localhost:5109/swagger
echo.
echo Default Credentials:
echo - Superintendent (Admin): admin@deped.gov.ph / admin123
echo - Don Montano Central IS:  principal.donmontano@deped.gov.ph / school123
echo - Umingan Central NHS:     principal.umingan@deped.gov.ph / school123
echo =========================================================================
pause
