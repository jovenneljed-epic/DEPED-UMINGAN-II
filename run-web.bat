@echo off
title DepEd School CMS - Web Frontend
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
cd /d "%~dp0DepEdSchoolCMS.Web"
echo Starting DepEd School CMS Web Portal on http://localhost:5173 ...
npm run dev
pause
