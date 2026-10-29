@echo off
title DepEd School CMS - Backend API
set "PATH=%LOCALAPPDATA%\Microsoft\dotnet;%PATH%"
cd /d "%~dp0DepEdSchoolCMS.Api"
echo Starting DepEd School CMS API on http://localhost:5109 ...
dotnet run
pause
