# TACTX MW — application Android (autonome)

**Aucun serveur n'est nécessaire.** L'APK contient tout : accueil, carte TACTX MAP (génération de PDF), bibliothèque (catalogue), formation TACTX Field (FR/EN, quiz, examen, certificat), compte, administration, charte. Le « serveur TACTX » tourne **dans l'application** : le vrai code `api/*.js`, avec une base SQLite (WASM) enregistrée dans le stockage du téléphone.

Contenu du dossier : `local/` (serveur embarqué : `sw-main.js`, `shims/`, `build-www.js`, test), `www/` (généré), `android/` (projet Android Studio : manifeste, icônes, `MainActivity.java`), `build-apk.sh` / `build-apk.bat`.

> **Limites à connaître**
> - Le projet n'a pas pu être compilé ni testé sur un téléphone dans l'environnement où il a été écrit (pas de SDK Android). Le serveur embarqué est en revanche testé dans Chromium (`npm run test:local`, 15 vérifications). Le premier build chez vous est la vraie vérification — voir « Si ça ne compile pas ».
> - **Données locales** : comptes, progression, notes, préférences restent **sur ce téléphone** (pas de synchro entre appareils). Désinstaller l'application les efface : utilisez *Compte → Exporter* pour sauvegarder.
> - Le **premier compte créé est l'administrateur**.
> - **Carte** : les tuiles viennent d'internet (OpenFreeMap, relief AWS, OpenSeaMap) puis restent en cache ; une zone jamais consultée n'est pas disponible sans réseau.
> - **Bibliothèque** : catalogue seulement ; l'import de PDF (OCR) n'existe pas dans l'application. Pas d'envoi d'e-mail ni de formulaire de contact.
> - Le hachage des mots de passe est un peu plus lent sur téléphone (1 à 2 s).

## 1. Prérequis (une fois)

| Outil | Version | Où |
|---|---|---|
| **Android Studio** (inclut le SDK et un JDK) | version récente (2024.3 « Ladybug » ou plus) | developer.android.com/studio |
| **SDK Platform 35** + *Build-Tools* | via *Android Studio → Settings → Languages & Frameworks → Android SDK* | |
| **Node.js** | 20 ou plus | nodejs.org |

Le projet utilise **Gradle 8.11** (téléchargé automatiquement par le wrapper) et **minSdk 29 (Android 10)**.

## 2. Compiler une APK de test (le plus simple)

Dans un terminal, depuis ce dossier `android-app/` :

```bash
./build-apk.sh        # Linux / macOS
build-apk.bat         # Windows
```

Le script installe les dépendances npm, assemble `www/` (site + carte + serveur embarqué `sw.js`), synchronise Capacitor puis lance Gradle. APK : `android/app/build/outputs/apk/debug/app-debug.apk`.

Si le terminal répond « SDK location not found » : ouvrez une fois `android/` dans Android Studio (il crée `local.properties`), ou créez ce fichier avec `sdk.dir=/chemin/vers/Android/Sdk`. Si Gradle trouve le JDK trop ancien : `JAVA_HOME` = le dossier `jbr` d'Android Studio.

### Avec l'interface Android Studio
```bash
npm install && npm run sync && npx cap open android
```
Puis *Build → Build APK(s)*, ou ▶ avec un téléphone en débogage USB ou un émulateur.

### Installer sur le téléphone
Copiez `app-debug.apk` sur le téléphone et ouvrez-le (autoriser « applications inconnues »), ou `adb install -r app-debug.apk`.

### APK « connecté » à votre serveur (tactx.dev)
`build-apk-connecte.bat` (Windows) ou `./build-apk-connecte.sh` : l'application ouvre `https://tactx.dev` ; les comptes et la base sont alors sur votre PC (voir `TUTO-cloudflare-tunnel.md`). Autre adresse : passez-la en argument.

## 3. Mettre à jour le contenu
Le contenu (site, formation, charte) est celui du dépôt au moment du build : modifiez `site/`, `web/`, `content/` ou `api/`, puis relancez `./build-apk.sh` (augmentez `versionCode`). Mode connecté (optionnel) : `TACTX_URL=https://serveur ./build-apk.sh` fait ouvrir ce serveur au lieu du serveur embarqué.

## 4. Version publiée (Play Store ou diffusion signée)
1. **Créer une clé de signature** (à conserver précieusement ; la perdre empêche toute mise à jour future) :
   ```bash
   keytool -genkeypair -v -keystore tactx-release.jks -alias tactx -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Créer `android/keystore.properties` (déjà ignoré par git) :
   ```
   storeFile=../tactx-release.jks
   storePassword=VOTRE_MOT_DE_PASSE
   keyAlias=tactx
   keyPassword=VOTRE_MOT_DE_PASSE
   ```
   (`storeFile` est relatif au dossier `android/` ; placez donc le `.jks` dans `android-app/`.)
3. Compiler : `./build-apk.sh release`
   - **AAB** (format exigé par le Play Store) : `android/app/build/outputs/bundle/release/app-release.aab`
   - **APK signée** : `android/app/build/outputs/apk/release/`
4. **Play Store** : compte développeur (25 $, une fois) sur play.google.com/console, nouvelle application, envoi du `.aab`, fiche (description, captures, icône 512 px, politique de confidentialité). Pensez à y indiquer la collecte de la **position** (GPS) et des **comptes** (e-mail, nom).
5. **Mises à jour** : augmentez `versionCode` (et `versionName`) dans `android/app/build.gradle` avant chaque nouvel envoi (actuellement 20900 / 2.9.0).

## 5. Ce que fait l'application
- Affiche le site embarqué dans une WebView plein écran (origine https://localhost) ; le bouton retour d'Android revient à la page précédente.
- Les liens vers d'autres sites (OpenStreetMap, Wikimedia…) s'ouvrent dans le navigateur du téléphone.
- **GPS** : permission demandée au premier usage (bouton « ma position » de la carte).
- **Fichiers** : PDF de carte, KMZ, GPX et export du compte sont enregistrés dans *Téléchargements* (message de confirmation à l'écran).
- Thème, langue et personnalisation suivent votre compte. **Impression** (diplôme, pages) : gestionnaire d'impression d'Android (PDF ou imprimante).

## 6. Si ça ne compile pas
- Lancez d'abord `npx cap sync android` (il régénère `capacitor.config.json` dans l'application) puis relancez.
- Erreur « Unsupported class file major version » ou « Java 17 required » → mauvais JDK : utilisez celui d'Android Studio (§2).
- Erreur de plateforme (« Failed to find target with hash string 'android-35' ») → installez *SDK Platform 35* dans le SDK Manager.
- Erreur dans `MainActivity.java` : envoyez-moi le message complet, le fichier est court (enregistrement des téléchargements) et facile à corriger.
- Page blanche au lancement : lancez `node local/build-www.js` à la main pour voir l'erreur, puis `npx cap sync android`. Au tout premier lancement l'application se recharge une fois (installation du serveur embarqué) : c'est normal.
- Pour voir les erreurs de la page : Chrome sur PC → `chrome://inspect` avec le téléphone branché (les builds *debug* sont inspectables).

## 7. Pour aller plus loin (non fait ici)
Cartes hors ligne par zone téléchargée à l'avance, import de PDF dans l'application (OCR), synchronisation des comptes entre appareils, notifications.
