@echo off
rem APK « connecté » : l'application ouvre votre serveur https://tactx.dev (base et comptes sur votre PC) au lieu du serveur embarqué.
rem Utilisez le JDK 21 (voir README-ANDROID.md). Pour une autre adresse : build-apk-connecte.bat https://autre.exemple
cd /d "%~dp0"
set TACTX_URL=https://tactx.dev
if not "%~1"=="" set TACTX_URL=%~1
if not exist node_modules call npm install
call node local/build-www.js || exit /b 1
call npx cap sync android || exit /b 1
cd android
call gradlew.bat assembleDebug
echo.
echo APK : android\app\build\outputs\apk\debug\app-debug.apk  (serveur : %TACTX_URL%)
