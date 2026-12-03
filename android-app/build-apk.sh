#!/usr/bin/env bash
# Usage : ./build-apk.sh            → APK de test (debug), 100 % autonome, prêt à installer
#         ./build-apk.sh release    → AAB + APK signés (voir README-ANDROID.md, « Version publiée »)
# Option : TACTX_URL=https://serveur ./build-apk.sh  → mode connecté (ouvre ce serveur au lieu du serveur embarqué)
set -euo pipefail
cd "$(dirname "$0")"
MODE="${1:-debug}"
[ -d node_modules ] || npm install
node local/build-www.js
npx cap sync android
cd android
if [ "$MODE" = "release" ]; then ./gradlew bundleRelease assembleRelease; echo; echo "AAB : android/app/build/outputs/bundle/release/app-release.aab"; echo "APK : android/app/build/outputs/apk/release/"; else ./gradlew assembleDebug; echo; echo "APK : android/app/build/outputs/apk/debug/app-debug.apk"; fi
