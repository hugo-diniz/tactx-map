#!/usr/bin/env bash
# APK « connecté » : ouvre votre serveur (par défaut https://tactx.dev) au lieu du serveur embarqué. Autre adresse : ./build-apk-connecte.sh https://autre.exemple
set -euo pipefail
cd "$(dirname "$0")"
export TACTX_URL="${1:-https://tactx.dev}"
[ -d node_modules ] || npm install
node local/build-www.js
npx cap sync android
(cd android && ./gradlew assembleDebug)
echo "APK : android/app/build/outputs/apk/debug/app-debug.apk  (serveur : $TACTX_URL)"
