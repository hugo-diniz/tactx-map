# Journal des versions

Toutes les versions de TACTX MW / TACTX MAP, de la plus récente à la plus ancienne. Le détail technique de chaque étape est dans [docs/HISTORIQUE.md](docs/HISTORIQUE.md).

## 2.10.2 — Site sur GitHub Pages
*Amélioration · 03/12/2026*

Le site est publié sur GitHub Pages (https://hugo-diniz.github.io/tactx-map/) : c'est la version autonome, qui fonctionne dans le navigateur de chaque visiteur (comptes et données restent sur son appareil). Ni newsletter, ni e-mail, ni veille de stage. Correctif : la carte était absente de l'application Android depuis la 2.10.0.

## 2.10.1 — Veille de stage : sources sans clé
*Amélioration · 23/11/2026*

La veille de stage propose des sources prêtes à l'emploi (HelloWork, PASS, défense / aéronautique) et lit désormais les listes paginées, avec un motif d'adresse des offres et l'option « page déjà filtrée sur les stages ».

## 2.10.0 — Veille de stage
*Nouveauté · 23/11/2026*

Une page privée de suivi des offres de stage (réservée à l'administrateur) surveille les sources configurées, note les offres selon le thème, le niveau et les dates, évite les doublons, suit les candidatures et envoie un récapitulatif par e-mail.

## 2.9.2 — Serveur plus robuste
*Correction · 17/11/2026*

Une coupure de connexion avec le serveur d'e-mails ne peut plus faire redémarrer l'API, et les erreurs inattendues sont consignées dans les logs au lieu d'arrêter le service. Le proxy retrouve plus vite l'API après un redémarrage (moins de pages 502).

## 2.9.1 — Newsletter plus belle et serveur SMTP intégré
*Amélioration · 17/11/2026*

La newsletter reprend la charte graphique : en-tête TACTX MW, illustration au choix, titre, encadrés, boutons, échelle graphique et pied de page sombre. Un serveur d'envoi Postfix avec signature DKIM est maintenant disponible dans le Docker (docker compose --profile smtp up -d) ; le guide TUTO-smtp.md décrit la configuration DNS.

## 2.9.0 — Newsletter et e-mails
*Nouveauté · 17/11/2026*

Une newsletter peut maintenant être rédigée en français et en anglais, prévisualisée, testée puis envoyée depuis l'administration (onglet Newsletter). L'abonnement se fait depuis l'accueil ou le compte, avec confirmation par e-mail, et chaque message contient un lien de désabonnement en un clic. La réinitialisation du mot de passe et la confirmation d'adresse utilisent le même serveur SMTP ; le guide TUTO-smtp.md explique la configuration.

## 2.8.0 — Illustrations et nouvelle icône Android
*Amélioration · 17/11/2026*

Seize illustrations au trait (relief, boussole, grille MGRS, abri, eau, feu, secours, météo, bibliothèque, attestation…) accompagnent maintenant la formation, la bibliothèque et le compte, en thème clair comme sombre. L'icône de l'application Android suit le style Nothing : pictogramme blanc au trait fin sur plaque sombre, avec version monochrome pour les icônes thématiques. Les marges haut de l'application tiennent compte de la caméra frontale.

## 2.7.0 — Application Android autonome
*Nouveauté · 17/11/2026*

L'application Android n'a plus besoin d'aucun serveur : le site, la carte, la bibliothèque (catalogue), la formation TACTX Field en français et en anglais, les comptes et l'administration sont dans l'APK, et le serveur TACTX tourne dans l'application. Les données (comptes, progression, notes) restent sur le téléphone ; la carte garde en cache les zones déjà consultées. Le premier compte créé est l'administrateur.

## 2.6.0 — Application Android
*Nouveauté · 17/11/2026*

Le projet contient maintenant le dossier android-app : une application Android (Capacitor) qui ouvre votre serveur TACTX MW en plein écran, avec icône, écran de démarrage, GPS et enregistrement des PDF, KMZ et GPX dans Téléchargements. Elle se compile avec Android Studio en une commande ; le guide pas à pas est dans README-ANDROID.md.

## 2.5.1 — Accueil plus visuel, moins de texte
*Amélioration · 17/11/2026*

La page d'accueil va à l'essentiel : trois grandes cartes illustrées (carte, bibliothèque, formation), des tuiles d'icônes pour les fonctions et trois gestes pour produire une carte. Le contexte, les objectifs, le calendrier, le budget, l'équipe et les risques sont regroupés dans un « Dossier du projet » replié, et seules les trois dernières nouveautés s'affichent.

## 2.5.0 — E-mails, MOOC en anglais et administration par compte
*Nouveauté · 17/11/2026*

L'envoi d'e-mails (serveur SMTP) permet de confirmer son adresse et de réinitialiser son mot de passe par un lien valable 1 heure. Le MOOC TACTX Field existe désormais en anglais (14 modules, 163 questions, interface bilingue FR/EN). Il n'y a plus de portail administrateur séparé : l'administrateur se connecte comme tout le monde avec son compte, et dispose en plus des paramètres d'administration du site.

## 2.4.0 — Un compte pour tout le site : personnalisation, favoris et historique
*Nouveauté · 17/11/2026*

Le compte vous suit sur toutes les pages : bouton de compte dans chaque en-tête, nouvelle page Mon compte, et un overall de personnalisation (thème, langue, couleur d'accent, taille du texte, police, contraste, animations, densité, avatar et indicatif). La carte garde vos favoris (vues enregistrées avec réglages et pages) et votre historique (recherches, PDF, impressions, exports Garmin et ATAK) et peut s'ouvrir avec vos réglages par défaut ; la bibliothèque mémorise favoris et documents ouverts. Sans compte, tout reste dans le navigateur et est fusionné à la connexion. Export JSON de vos données et suppression complète du compte.

## 2.3.0 — Comptes apprenants et attestation en PDF
*Nouveauté · 17/11/2026*

Créez un compte pour enregistrer votre progression dans la formation sur le serveur et la retrouver sur tous vos appareils. L'examen final est réservé aux comptes dont tous les QCM sont validés, et délivre une attestation de réussite à télécharger en PDF, avec numéro et QR code de vérification.

## 2.2.0 — Formation TACTX Field : lecture de carte et survie
*Nouveauté · 17/11/2026*

Un MOOC gratuit de 14 modules (lecture de carte militaire et outdoor, survie), avec exercices interactifs de grille et d'azimut, QCM corrigés côté serveur, examen final de 60 questions tirées au sort et attestation de réussite imprimable, vérifiable par son numéro et son QR code.

## 2.1.0 — Polices de la charte, mindmap cartographique, onglet Système
*Amélioration · 17/11/2026*

Barlow Condensed, IBM Plex Sans et IBM Plex Mono, hébergées sur le site. Nouvelle mindmap façon planche cartographique. Onglet Système dans l'administration : état du serveur et sauvegardes automatiques de la base.

## 2.0.1 — Bibliothèque : la liste s'affiche par défaut
*Amélioration · 17/11/2026*

La liste est la vue par défaut ; la mindmap devient une option. Raccourci `/` pour la recherche.

## 2.0.0 — Bibliothèque de PDF, recherche, étiquettes et import avec OCR
*Nouveauté · 17/11/2026*

Une bibliothèque de publications sur la survie, l'orientation, la montagne, l'infanterie et l'artillerie, avec recherche, étiquettes et carte mentale. Depuis l'administration, vous importez vos propres PDF : le texte est extrait et l'OCR s'applique aux pages scannées pour la recherche plein texte.

## 1.8.0 — Thème clair/sombre et histoire des cartes militaires
*Nouveauté · 17/11/2026*

Le site propose un mode clair et un mode sombre, une nouvelle présentation, et une section sur l'histoire des cartes militaires.

## 1.7.0 — Charte graphique TACTX Field et contenu éditable
*Nouveauté · 17/11/2026*

Une charte graphique complète (logo, couleurs, typographie, composants), des sections du site pilotées par un contenu éditable depuis l'administration, et un formulaire de contact.

## 1.6.0 — Site TACTX MW et portail d'administration
*Nouveauté · 17/11/2026*

Nouvelle page d'accueil de présentation, notes de mise à jour publiées depuis un portail d'administration (base SQLite), et carte accessible sous `/map/`. Le tout dans le même Docker.

## 1.5.0 — Échelles armée française / OTAN et mode Nuit sombre
*Nouveauté · 17/11/2026*

Nouvelles échelles 1:5K et 1:10K (urbain : contour de chaque bâtiment, grille de 100 m), 1:100K, 1:200K et 1:250K. Le mode Nuit devient une carte sombre : fond anthracite, courbes gris clair, symboles blancs.

## 1.4.0 — Export PDF beaucoup plus rapide
*Amélioration · 17/11/2026*

Un moteur de rendu réutilisé pour toutes les pages, 2 pages en parallèle, obstacles et noms de lieux préparés pendant le rendu, couche FEMA ignorée hors États-Unis. Le mode Nuit n'écrase plus la carte en noir.

## 1.3.0 — A4/A3, hors ligne, GPX/KML, mesure, assemblage
*Nouveauté · 17/11/2026*

Papiers US Letter, A4 et A3 ; cache hors ligne des tuiles ; import GPX/KML avec liste MGRS au mètre ; page d'assemblage ; outil Mesurer (gisements de grille et magnétique, mils) ; planche règle / romer / rapporteur ; barre de progression, Annuler et Réessayer ; encres Éco et Nuit ; cartouche FR/EN.

## 1.2.0 — Interface FR/EN, cadre d'export et bâtiments 3D
*Nouveauté · 17/11/2026*

Sélecteur de langue (par défaut celle du navigateur), cadre de sélection en gras, bâtiments gris foncé visibles à tous les zooms et en 3D.

## 1.1.0 — Légende et cartouche identiques à l'original
*Amélioration · 16/11/2026*

Légende, guides d'impression et de relief, cartouche (barres d'échelle, angle G–M, QR) et symboles repris à l'identique.

## 1.0.0 — Première version de TACTX MAP
*Nouveauté · 15/11/2026*

Générateur de cartes topographiques imprimables en PDF : grille MGRS, ombrage, courbes de niveau, choix de pages, exports Garmin et ATAK, recherche par MGRS, lat/lon ou lieu.

