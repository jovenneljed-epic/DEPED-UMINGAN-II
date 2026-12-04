@echo off
setlocal enabledelayedexpansion
title DepEd School CMS - Push to GitHub
color 0A
cls

echo ======================================================================
echo           DEPED SCHOOL CMS - PUSH TO GITHUB REPOSITORY
echo ======================================================================
echo  This script will push your full DepEd School CMS project to GitHub.
echo ======================================================================
echo.

set "PATH=%LOCALAPPDATA%\Programs\Git\cmd;%PATH%"

:: Ensure git works
git --version >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Git is not found.
    pause
    exit /b 1
)

:: Stage all files and commit
echo [*] Staging all files...
git add .
git commit -m "Update DepEd School CMS" 2>nul

echo.
echo Current remote origin:
git remote get-url origin 2>nul
echo.
echo ======================================================================
echo  Press [1] to Push to existing repository:
echo        https://github.com/jovenneljed-epic/DEPED-UMINGAN-II.git
echo.
echo  Press [2] to Push to a different / new GitHub repository URL
echo ======================================================================
echo.
set "choice="
set /p choice="Enter choice (1 or 2, default is 1): "

if "%choice%"=="2" goto custom_repo
git remote set-url origin https://github.com/jovenneljed-epic/DEPED-UMINGAN-II.git
goto do_push

:custom_repo
echo.
set "new_repo="
set /p new_repo="Paste your GitHub repository URL: "
if not "!new_repo!"=="" (
    git remote set-url origin "!new_repo!"
)

:do_push
echo.
echo Pushing to:
git remote get-url origin
echo.
echo [*] Pushing to GitHub (main branch)...
echo [i] If prompted, sign in via browser or paste your GitHub Personal Access Token.
echo.
git push -u origin main

if %errorlevel% equ 0 (
    echo.
    echo ======================================================================
    echo           SUCCESSFULLY PUSHED TO GITHUB!
    echo ======================================================================
    echo  Your code is now safely backed up and synced on GitHub.
    echo ======================================================================
) else (
    echo.
    echo [!] Push failed. Please check your GitHub permissions or credentials.
)

pause
