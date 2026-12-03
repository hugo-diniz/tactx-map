@echo off
rem Usage : build-apk.bat            (APK de test autonome)   |   build-apk.bat release
rem Option : set TACTX_URL=https://serveur avant de lancer = mode connecté (sinon serveur embarqué)
cd /d "%~dp0"
if not exist node_modules call npm install
call node local/build-www.js || exit /b 1
call npx cap sync android || exit /b 1
cd android
if /i "%~1"=="release" (call gradlew.bat bundleRelease assembleRelease) else (call gradlew.bat assembleDebug)
echo.
echo APK de test : android\app\build\outputs\apk\debug\app-debug.apk
