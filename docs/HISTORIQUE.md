# Historique détaillé du projet

Notes techniques conservées de l'ancien README, version par version (les entrées les plus récentes sont à la fin). Pour une lecture rapide, voir le [journal des versions](../CHANGELOG.md).

---

## Point de départ : TACTX MAP

Site statique (nginx) : tu choisis une échelle, tu poses des pages sur la carte, et ton navigateur génère un **PDF US Letter** (carte, grille MGRS, relief, courbes, cartouche avec logo, déclinaison, QR code) ou un **KMZ Garmin / ATAK**. Le rendu se fait dans le navigateur ; le conteneur ne sert que les fichiers.

## 1. Installation
```bash
cd tactx-map
docker compose up -d --build
```
Ouvre **http://localhost** (ou http://localhost:8081) : la page de présentation TACTX MW ; la carte est sous `/map/` (arrêt : `docker compose down`). Prérequis : Docker, un navigateur avec WebGL (Chrome, Edge, Firefox) et Internet (tuiles, relief, lieux). Les bibliothèques JS sont embarquées dans `web/vendor/` (aucun CDN).

## 2. Menu de gauche (même contenu que ton site de référence)
- **Scale** : 1:25K, 1:50K, 1:24K, 1:48K, 1:15K ; Portrait / Landscape.
- **Pages** : *Click* pose une page, reclic la retire ; *Shift-drag* couvre une zone ; *Drag* déplace une page (ses bords s'accrochent aux pages voisines, sinon pas de 1 km) ; flèches : décalent la dernière page. Undo / Redo / Clear all / Zoom to pages.
- Un **cadre sombre en pointillés** suit la souris et montre la zone exacte qui sera exportée. Les pages posées sont bleues, avec leur référence MGRS et une pastille numérotée ; un **quadrillage bleu pointillé** montre les pages voisines possibles.
- **Les pages sont mémorisées par échelle et orientation** : en passant à 1:50K, la carte repart vide et une pastille propose « Back to your N pages at 1:25,000 ».
- **Download / Print / Share** (le lien de partage contient réglages et pages), estimation « About N s to render, N MB ».
- **Map** : Units, Labels, Ink (Colour/B&W), Hillshade, Contours, Secondary (UTM / Lat-Long, en bleu dans les marges), puis les interrupteurs Tree cover, Flood zones, Power lines, Pipelines, Buildings, Marine chart et **More layers** (Terrain, Cover, Water, Transport, Structures, Places, Grid).
- **Legend / Printing guide / Terrain guide** : PDF ouverts dans un nouvel onglet (légende avec romers découpables, guide d'impression et de raccord, schémas de relief).
- Recherche en haut : **ville, code postal, MGRS (31TCJ 98 88) ou « lat, lon »**, bouton de géolocalisation.
- Onglets **Garmin** et **ATAK** : KMZ d'images géoréférencées.

## 3. Le PDF
Carte orientée nord de grille, grille MGRS au km avec repères tous les 100 m, cartouche (en bas, **à droite en paysage**) avec **ton logo**, référence du coin SW, « 14 KM NE OF … », échelle, SW lat/lon, équidistance, angle G–M et variation annuelle (WMM-2025), barres km (100 mm) et miles, diagramme de déclinaison, QR code. Pages triées du nord au sud puis d'ouest en est. Imprime à **100 % / taille réelle** et vérifie que la barre km mesure 100 mm.

## 4. Couches (OpenStreetMap)
Les interrupteurs agissent sur le style OpenFreeMap par type de données (`web/styleopts.js`). Les éléments tactiques (tours, relais, éoliennes, sous-stations, zones militaires, portails, bornes, services, points de vue…) viennent d'Overpass et ne s'affichent qu'à partir du zoom 10 ; leur complétude dépend d'OSM. Symboles : T tour/mât, W éolienne, Ps sous-station, C cheminée, S silo, R réservoir, E château d'eau, M militaire, H hôpital, P police, F pompiers, e/s eau/source, G grotte, V point de vue, A abri, K carburant, BM borne.
Interrupteurs grisés (aucune donnée libre exploitable) : Terrain names, Flow arrows, Ocean currents, Trade routes, Type words.

## 5. Changer le nom ou le logo
Le logo est `web/logo-white.png` (en-tête), `web/favicon.png` et `web/logo.js` (PDF : image encodée en base64). Le nom « TACTX MAP » est dans `web/index.html`.

## 6. Structure
```
web/app.js       carte, pages, couches, rendu, exports
web/styleopts.js interrupteurs de couches (testé)
web/geo.js       UTM / MGRS / convergence / grille / recherche MGRS
web/layout.js    page PDF : grille, cartouche, logo, QR
web/legend.js    PDF légende, impression, terrain
web/vendor/      MapLibre, maplibre-contour, proj4, jsPDF, qrcode, JSZip, geomagnetism
test/            npm install && npm test
```

## 7. Limites connues
- **Vérifié** : calculs de grille et de déclinaison (identiques à ton PDF d'exemple), mise en page PDF (portrait/paysage), guides, interrupteurs de couches (contre le style OSM Liberty, dont OpenFreeMap dérive), et l'interface avec une carte simulée (pages, jeux par échelle, partage). **Non vérifié ici** : le rendu WebGL réel, le style OpenFreeMap lui-même (inaccessible depuis mon environnement), Overpass, FEMA, l'import des KMZ et l'image Docker. Si un interrupteur n'a aucun effet chez toi, envoie-moi le nom de la couche concernée.
- Forêts = forêts OSM (pas Meta/WRI) ; pas d'obstacles FAA ; pas de vidéo d'aide.
- Le QR contient l'adresse de ton serveur (ex. `localhost:8081`) : il ne rouvre les pages que sur un appareil qui la joint.
- Usage personnel : ne pas générer en masse avec les services publics (OpenFreeMap, Overpass, Nominatim, AWS).

## Nouveautés de cette version : même PDF, mêmes symboles que la référence
- **Légende** (`Legend.legend`) : reprend l'image des symboles de la légende de référence (`web/legend-data.js`, 300 dpi) avec les textes aux mêmes positions, les romers 1:25K / 1:24K / 1:50K / 1:48K au même style (échelles en haut et à droite), la lecture de grille, l'angle G–M. Seuls la marque (logo « TACTX MAP ») et l'adresse en pied de page changent.
- **Icônes de carte** (`web/icons.js`, 48 symboles découpés dans cette même légende : église, mosquée, pompiers, hôpital, cabane, point de vue, château d'eau, tour, relais, éolienne, silo, cheminée, réservoir, carburant, grotte, sommet, etc.). Elles servent pour les POI OpenStreetMap, les sommets et la couche tactique, donc ce que vous voyez sur la carte est ce que montre la légende.
- **Style d'impression** (`web/printstyle.js`) : fond neutre, bois verts, eau bleu-gris à contour sombre, bâtiments sombres, routes noires, routes principales rouges, pistes en tirets, sentiers en pointillés, rails, bacs, courbes brunes numérotées, ombrage gris. Il est appliqué avant les interrupteurs de couches.
- **Page** : cartouche refait comme la référence (identifiant condensé, valeurs en police à chasse fixe, barres km et miles avec premier bloc subdivisé en 5, diagramme GN / TN (étoile) / MN, QR 15 mm), crédits dans la marge gauche et avertissements dans la marge droite, mention « NEAR … » quand la page est à moins de 3 km d'un lieu.
- Correction : en paysage, le QR code sortait de la page (il est maintenant dans le cartouche, à droite).
- Rendu des cartes à 300 dpi (comme la référence).

### Ce qui ne peut pas être identique
- Les polices de la référence (condensées) ne sont pas redistribuables : les textes utilisent Helvetica et Courier, avec une compression horizontale pour l'aspect condensé.
- Couche « Meta, WRI » (arbres), obstacles FAA, noms de terrain GNIS, flèches de courant : données non libres ou non disponibles, donc absentes. Les forêts viennent d'OpenStreetMap.
- Le style de la carte n'a pas pu être comparé visuellement à la carte de référence ici (pas d'accès aux tuiles depuis mon environnement) : il est validé par le validateur officiel de MapLibre, les icônes ont été rendues en WebGL, mais les couleurs et épaisseurs restent à ajuster dans `web/printstyle.js` après un premier essai chez vous.

## TACTX MW : site de présentation et administration (v9)

`docker compose up -d --build` démarre maintenant **deux conteneurs** :

| Conteneur | Rôle |
|---|---|
| `web` (nginx) | page de présentation `/`, portail `/admin/`, carte TACTX MAP `/map/`, cache de tuiles `/p/…` |
| `api` (Node 22 + SQLite) | notes de version publiques (`/api/notes`) et administration (`/api/admin/…`, réservée aux comptes de rôle admin) |

- **Page d'accueil** (`http://localhost`) : présentation du projet, fonctions, tableau des échelles et **notes de mise à jour** lues dans la base ; boutons « Ouvrir TACTX MAP » vers `/map/` ; FR/EN selon le navigateur. Un lien « ← TACTX MW » ramène de la carte à l'accueil.
- **Administration** (`http://localhost/admin/`) : **pas de connexion séparée** (voir v17). On se connecte comme tout le monde, sur `/mooc/#/compte` ou le bouton de compte ; un compte de rôle **admin** voit en plus le lien « Administration ». On y crée, modifie, publie / dépublie, épingle et supprime des notes (FR et EN, aperçu), le bandeau d'annonce, la bibliothèque PDF, les apprenants et les paramètres système.
- **Compte administrateur** : au premier démarrage, le compte `ADMIN_EMAIL` (par défaut `admin@tactx.local`) est créé avec `ADMIN_PASSWORD` (copiez `.env.example` en `.env`) ; sans mot de passe défini, un mot de passe aléatoire est affiché par `docker compose logs api`. Il se change comme celui de n'importe quel compte, depuis « Mon compte ».
- **Données** : la base est dans le volume Docker `tactx-data` (survit aux redémarrages et aux rebuilds). Sauvegarde : `docker compose cp api:/data/tactx.db ./sauvegarde.db`.
- **Sécurité** : mot de passe haché (scrypt), session signée (cookie HttpOnly, SameSite=Strict), essais limités par adresse, notes rendues sans HTML brut (pas d'injection), en-têtes CSP sur l'accueil et l'administration. Pour un usage en réseau, placez-le derrière HTTPS.
- **Sans Docker** : `npm run dev` (Node 22) lance le même ensemble sur http://localhost:8080 (mot de passe de test `dev-password-123`).
- Tests : `npm test` (inclut l'API) et `node test/site.e2e.js` (Chromium : accueil, administration, XSS, accès à la carte).

## v11 : thème clair/sombre, histoire des cartes, bibliothèque PDF (à venir)

- **Thème clair / sombre** : bouton en haut du site (aussi sur `/brand/` et `/admin/`). Par défaut, le réglage du système ; le choix est mémorisé dans le navigateur.
- **Design du site** revu : titres en serif système, sections numérotées en marge, filets à la place des cartes encadrées, motifs de la charte employés avec retenue.
- **Histoire des cartes militaires** (du papyrus de Turin à aujourd'hui) avec images de Wikimedia Commons. Les images sont chargées depuis `upload.wikimedia.org` (autorisé dans la CSP de `headers-site.inc`) : elles ne s'affichent qu'en ligne, et si une image manque, son bloc se replie proprement. Chaque image renvoie vers sa page Commons (auteur et licence exacts). Les adresses d'images n'ont pas pu être ouvertes depuis l'environnement de développement : si l'une d'elles est cassée, remplacez `src` dans Administration > Contenu > « Histoire des cartes » (seuls `upload.wikimedia.org` et `assets/` sont acceptés).
- **Bibliothèque PDF** : section « prévue » (survie, infanterie, artillerie, montagne, orientation). Aucun document n'est encore publié ; règle de départ : uniquement des documents publics ou sous licence libre, avec source et licence. Les visiteurs peuvent proposer un document via le formulaire (objet « Bibliothèque »).
- Toutes les nouvelles sections se modifient dans l'administration (onglet Contenu).

## v10 : charte graphique « TACTX Field » et sections du site

- **Charte commune** carte + site : jetons dans `site/brand/tokens.css` (palette charbon / olive / ambre, polices système, rayon 2 px), logo `site/brand/tactx-mark.svg`. Page de la charte : `http://localhost/brand/` (nuancier avec contrastes, règles, téléchargements).
- **Le site présente les 9 sections** : résumé et accroche, contexte, objectifs et périmètre, solution et livrables, calendrier, budget, équipe et partenaires, risques, appel à l'action et contact (plus les nouveautés).
- **Textes modifiables sans toucher au code** : portail `/admin/` → onglet **Contenu** (un bloc JSON FR/EN par section ; « Rétablir » revient à l'original `content/default.json`). Les montants, dates de livraison, équipe et e-mail de contact sont à renseigner : rien n'a été inventé (« À définir », « À chiffrer »).
- **Formulaire de contact** : messages enregistrés dans la base (onglet **Messages**), 5 par heure et par IP, champ piège anti-robot. Aucun e-mail n'est envoyé.
- Correctif : la suppression d'une note dans l'administration était refusée (415) ; corrigé.
- Docker : l'API se construit maintenant depuis la racine du projet (`docker compose up --build`).

## Nouveautés v6 (A4/A3, hors ligne, GPX, mesure…)

- **Papier : US Letter, A4, A3** (sélecteur « Papier »). Le cadre de carte et le cartouche s'adaptent à la feuille ; chaque combinaison échelle / orientation / papier garde son propre jeu de pages. Les tailles affichées sur les boutons d'échelle suivent le papier.
- **Cache hors ligne** (version Docker) : interrupteur « Cache local des tuiles ». Les tuiles vectorielles, le relief (Terrarium), les polices et la carte marine passent par `/p/…` dans nginx et sont conservées dans un volume Docker (`tactx-tiles`). « Enregistrer cette zone hors ligne » précharge les pages choisies (+ marge) jusqu'au zoom 14/15. Il faut avoir **vu la zone une fois en ligne** (ou l'avoir enregistrée) ; la recherche de lieux (Nominatim), les obstacles/lignes électriques (Overpass) et les zones inondables (FEMA) ne sont pas mis en cache. Hors Docker (serveur statique simple), l'interrupteur se désactive de lui-même.
- **Import GPX / KML** : traces et points affichés sur la carte **et dans le PDF** (trait magenta, noms des points). Le PDF ajoute une feuille « Points de passage » : nom, **MGRS au mètre**, latitude/longitude et numéro de page (+ départ et arrivée de chaque trace). Désactivable.
- **Page d'assemblage** : une feuille avec la disposition des pages et leur numéro (nord → sud, ouest → est) ; chaque carte porte « Feuille n / N » dans le cartouche.
- **Outil Mesurer** (carte) : distance cumulée, dernier tronçon, **gisement de grille** et **azimut magnétique** en degrés et en mils, MGRS au mètre du dernier point. `Échap` ou « Terminé » pour quitter.
- **Règle et rapporteur** : planche imprimable à l'échelle choisie (barre de contrôle de 100 mm, règle en km, romer de 1 km gradué tous les 100 m, rapporteur 360°). Disponible en bouton ou ajoutée au PDF.
- **Rendu** : barre de progression, bouton **Annuler**, bouton **Réessayer** (les pages déjà rendues sont gardées en mémoire, on reprend où ça s'est arrêté), nouvelle tentative automatique de chaque page, qualité Brouillon / Standard / Haute (résolution et compression JPEG).
- **Encres** : Couleur, N&B, **Éco** (couleurs allégées, sans ombrage : moins d'encre) et **Nuit** (rouge sur noir, pour la lampe rouge). S'appliquent au PDF et au KMZ.
- **Langue de la feuille** : le cartouche, les mentions, l'assemblage, les outils et la liste de points sont imprimés en français ou en anglais, au choix à l'export (par défaut la langue de l'interface).

Tests : `npm test` (unitaires + test de fumée) et, si Playwright est installé, `node test/e2e.js` (Chromium : A4, mesure, GPX, PDF complet de 5 pages).

## v7 : rendu plus rapide, mode Nuit corrigé

- Un seul moteur de rendu par fil (2 en parallèle), réutilisé pour toutes les pages : style, polices, icônes et tuiles voisines ne sont plus rechargés à chaque page.
- Obstacles / lignes (Overpass) et noms de lieux (Nominatim) sont demandés pour toutes les pages **pendant** que les cartes se rendent, avec un délai maximal de 25 s.
- La couche FEMA (zones inondables, États-Unis uniquement) n'est plus attendue quand aucune page n'est aux États-Unis : c'était une cause probable de plusieurs minutes d'attente par page.
- Attente de chargement par sondage court au lieu de délais fixes ; plafonds de sécurité conservés.
- Nuit : le fond de la carte devient rouge très sombre et tout ce qui est plus foncé ressort en rouge vif (avant, les tons moyens s'écrasaient en noir).

## v8 : échelles armée française / OTAN, mode Nuit « carte sombre »

- **Nouvelles échelles** : 1:5K et 1:10K (urbain : contour fin de chaque bâtiment, grille de 100 m), 1:100K (armée française / OTAN opératif), 1:200K, 1:250K (JOG). Les 1:25K et 1:50K restent les échelles tactiques françaises / OTAN. La grille s'adapte : 100 m en urbain, 1 km, puis 10 km aux petites échelles ; barres km/miles, règle et romer de la planche d'outils aussi. Équidistance des courbes : 5 m en urbain, 40 m au 1:100K, 100 m au-delà. Le détail des bâtiments est limité par les données OpenStreetMap (tuiles jusqu'au zoom 14, sur-agrandies). Au-delà de ~60 km d'emprise, les obstacles/lignes (Overpass) ne sont pas interrogés.
- **Nuit** : fond anthracite, courbes et traits gris clair, symboles blancs, sans ombrage (comme une carte sombre).

## Langue (FR / EN)
Le sélecteur **EN / FR** de l'en-tête change toute l'interface (menus, couches, messages, aide). La langue par défaut est celle du navigateur ou du système (`navigator.languages`) : français si elle commence par « fr », anglais sinon ; le choix est mémorisé. Les guides PDF (Légende, Impression, Relief) sont générés dans la langue choisie ; les textes des pages de carte (cartouche) restent en anglais, comme sur les cartes de référence. Pour ajouter une langue, complétez `web/i18n.js` (chaînes) et `web/legend.js` (guides).

## Si vous ne voyez pas les changements
Après une mise à jour : `docker compose up -d --build` (sans `--build`, l'ancienne image reste en place). Le numéro de version est affiché tout en bas du menu de gauche (« TACTX MAP · v5 »). Si ce n'est pas v5, c'est l'ancienne image ou le cache : le serveur envoie maintenant `Cache-Control: no-cache`, un simple rechargement suffit ensuite.

## Corrections récentes
- **Cadre d'export invisible** : la cause était technique (les couches du cadre, du quadrillage et du « ghost » n'étaient jamais ajoutées après le premier style). Elles le sont maintenant à chaque rechargement du style. Si le cadre est plus grand que la vue (zoom fort), un bandeau « Afficher le cadre » recale la carte ; le recalage est aussi automatique quand on change d'échelle ou d'orientation.
- **Bâtiments qui disparaissaient au zoom** : le style de base les masquait au-delà du zoom 14. Ils restent maintenant visibles à tout zoom, en gris foncé ; le bouton 3D les extrude.

## 8. Dépannage
| Symptôme | Piste |
|---|---|
| « Render failed » | Console (F12) ; moins de pages, ou `pixelRatio: 3` → `2` dans `renderMapPx` (app.js). |
| Carte vide | `tiles.openfreemap.org` inaccessible. |
| Pas de courbes / grille | Zoomer (courbes dès z8, grille dès z8,5), vérifier les interrupteurs. |
| Éléments tactiques absents | Zoom ≥ 10 ; Overpass parfois saturé, réessaie. |

## v12 — Bibliothèque, recherche, mindmap, import PDF + OCR

- **Bibliothèque** (`/library/`) : 9 publications publiques (survie, orientation, montagne, infanterie, artillerie), cataloguées dans `content/default.json` (`catalog`). Les PDF sont **liés vers leurs sources officielles** ; pour des copies locales : `npm run library:fetch` (machine avec Internet) → `site/library/files/` + `available.json`.
- **Recherche** : mot/titre/étiquette, filtres par thème et par étiquettes (compteurs), vue **mindmap** (par thème ou par étiquette, état dans l'URL) et vue liste. FR/EN.
- **Vos propres PDF** : admin → onglet « Bibliothèque PDF » : glisser-déposer, OCR automatique (pdftotext puis tesseract fra+eng pour les pages scannées), progression, métadonnées/étiquettes éditables, publication. Recherche plein texte (SQLite FTS5) avec passages et numéros de page.
- **Docker** : reconstruire l'image `api` (poppler-utils, tesseract). nginx : route d'upload jusqu'à 160 Mo. Variables : `MAX_PDF_MB`, `OCR_MAX_PAGES`.
- **Header** corrigé : « Ouvrir la carte → » toujours visible, liens secondaires dans « Plus ».
- Limites : documents du catalogue vérifiés par métadonnées seulement, liens/images Wikimedia non testés hors ligne ; vous êtes responsable des droits des PDF que vous importez.

### v12.1
- Bibliothèque : la **liste** est la vue par défaut (tri par année décroissante, pertinence plein texte si recherche) ; la mindmap est une option (`#v=map`). Raccourci `/` pour la recherche, `Échap` pour en sortir.

## v13 — Charte typographique, mindmap « planche cartographique », exploitation Docker

- **Polices** (auto-hébergées, SIL OFL, `site/brand/fonts/`) : *Barlow Condensed* (titres), *IBM Plex Sans* (texte), *IBM Plex Mono* (données). Aucun appel à un service tiers ; jetons dans `site/brand/tokens.css`, page `/brand/` mise à jour.
- **Mindmap** : repères rectangulaires (rayon 2 px), quadrillage et courbes de niveau en fond, thèmes numérotés en capitales condensées, références de documents en mono, étiquettes `#tag`. Clair/sombre.
- **Système** (admin → onglet « Système ») : espace disque, taille de base, PDF indexés/en échec/en attente, état de l'OCR, uptime ; **sauvegardes automatiques** de la base (instantané SQLite cohérent toutes les `BACKUP_EVERY_H` h, `BACKUP_KEEP` conservées), bouton « Sauvegarder maintenant » et téléchargement. Restauration : arrêter l'API, remplacer `/data/tactx.db` par la sauvegarde, redémarrer. Les PDF (volume `tactx-data`, dossier `pdfs/`) se sauvegardent avec `docker run --rm -v tactx-data:/d -v "$PWD":/b alpine tar czf /b/pdfs.tgz -C /d pdfs`.
- **Docker** : `.env.example` (mot de passe, port, limites PDF/OCR, sauvegardes, fuseau), healthchecks web (`/healthz`) et api, `web` attend que `api` soit « healthy », `no-new-privileges`, `cap_drop: ALL` + `/tmp` en tmpfs pour l'API, cache d'un an pour les polices.
- Non testé ici : build Docker réel, tmpfs/cap_drop en conditions réelles (si l'OCR échoue, retirer `tmpfs`/`cap_drop` de l'API dans `docker-compose.yml`).

## v14 — Formation TACTX Field (MOOC) et versionnage 2.x

### Versionnage
Un seul numéro pour la suite TACTX MW (`package.json` et `api/version.js`, affiché dans le pied de page et `/api/health`). **1.x** = avant la bibliothèque, **2.x** = depuis. Correspondance avec les anciens noms : v1→1.0.0, v4→1.1.0, v5→1.2.0, v6→1.3.0, v7→1.4.0, v8→1.5.0, v9→1.6.0 (site et admin), v10→1.7.0 (charte), v11→1.8.0 (thème, histoire) ; **2.0.0** bibliothèque + OCR, 2.0.1 liste par défaut, 2.1.0 polices/mindmap/système, **2.2.0 formation**. Les notes de version d'une base existante sont renumérotées automatiquement au démarrage (une seule fois), et les entrées manquantes ajoutées.

### La formation (`/mooc/`)
- **14 modules, 42 leçons** en français : *Lecture de carte (militaire et outdoor)* — échelle et marges, relief, latitude/UTM/MGRS, boussole et azimuts, navigation, analyse du terrain (OAKOC) et itinéraires, GPS/impression ; *Survie* — principes et mental, chaleur/froid/abri, eau, feu et alimentation, alerte et signalisation, premiers secours en milieu isolé, milieux et dangers. Glossaire de 37 termes.
- **Exercices interactifs** : lecture et placement de références de grille ; azimuts, contre-azimuts, déclinaison.
- **QCM par module** (≥ 5 questions, réussite à 70 %), **corrigés par le serveur** avec explication. La banque compte 163 questions ; les questions réservées à l'examen ne sont jamais envoyées avec le cours.
- **Examen final** : 60 questions tirées au sort (30 par parcours, réparties entre les modules), options mélangées, 90 minutes, jeton signé à usage unique. Réussite à 80 % au total et 70 % dans chaque parcours ; mention à 90 %. En cas d'échec : modules à revoir, sans les corrigés.
- **Attestation** imprimable (A4 paysage, « Imprimer / enregistrer en PDF »), numéro `XXXX-XXXX-XXXX`, QR code, vérifiable publiquement (`/mooc/#/attestation/<n°>`). Onglet admin « Formation » : liste, statistiques, révocation.
- Progression des leçons et des QCM : `localStorage` de l'appareil (aucun compte). L'examen est ouvert à tous : le conseil de valider les QCM avant est une recommandation, pas un verrou.
- **Limites** : le nom saisi n'est pas vérifié ; l'attestation est une attestation de réussite à une formation d'initiation, **pas un diplôme ni une qualification** (la mention figure sur la page et l'attestation) ; contenu en français seulement ; les contenus ont été rédigés de bonne foi à partir de pratiques courantes (OTAN, secourisme, montagne) mais ne remplacent pas un stage de premiers secours ni une formation encadrée — à faire relire par un professionnel avant tout usage officiel.
- **Éditer le cours** : modifier `content/mooc.json` (modules, leçons, questions `{q,o,a,why,exam}`), puis `npm run mooc:build` (régénère `site/mooc/course.json`, la version publique sans réponses) et `npm test`. Docker : reconstruire les images.

## v15 — Comptes apprenants et attestation PDF (2.3.0)

- **Comptes** (`/mooc/#/compte`) : e-mail + mot de passe (10 caractères minimum, haché scrypt), nom complet imprimé sur l'attestation. Session par cookie signé `tmw_learner` (HttpOnly, SameSite=Strict, 30 jours) ; écritures en JSON uniquement. Changer le mot de passe ou le faire réinitialiser par l'admin ferme les sessions ouvertes. Anti-abus : création de compte 6/h/IP, connexion 8 essais/10 min.
- **Progression côté serveur** : leçons lues et résultats des QCM (meilleur score, validé ou non). Les QCM sont enregistrés **par le serveur** au moment de la correction : un client ne peut pas déclarer un module validé. À la première connexion, la progression locale de l'appareil (leçons lues) est reprise.
- **Examen** réservé aux comptes dont les 14 QCM sont validés (vérifié par le serveur) ; 3 examens remis par 24 h au maximum. Attestation rattachée au compte.
- **Attestation PDF** : `GET /api/mooc/cert/<n°>.pdf` (A4 paysage, générée par le serveur sans dépendance — `api/pdf.js`, polices standard, QR code vectoriel). Lien de vérification : `PUBLIC_URL` si défini, sinon déduit de l'hôte de la requête. Boutons « Télécharger le PDF » à la fin de l'examen, dans le compte et sur la page de l'attestation.
- **RGPD / vie privée** : données conservées = nom, e-mail, progression, attestations. L'apprenant peut supprimer son compte (avec ou sans ses attestations) ; l'admin peut supprimer un compte, réinitialiser un mot de passe (mot de passe temporaire affiché une fois) et révoquer une attestation (onglet « Formation »).
- **Limites** : sans SMTP configuré (voir v17), aucun e-mail n'est envoyé : l'adresse n'est ni vérifiée ni utilisable pour une récupération automatique du mot de passe — en cas d'oubli, passer par l'administrateur. Le nom n'est pas contrôlé. Pas de limite d'âge ni de consentement parental gérés : à adapter si le public inclut des mineurs. Sauvegarder la base (onglet Système) sauvegarde aussi les comptes : à protéger.
- **Notes de version** : chaque note d'origine de `api/seed.js` est ajoutée une seule fois aux bases existantes lors d'une mise à jour.

## v16 — Un compte pour tout le site (2.4.0)

Le compte créé pour la formation devient **le compte du site** : même cookie, même mot de passe, mais ses données suivent l'utilisateur partout.

- **Bouton de compte dans chaque en-tête** (site, bibliothèque, carte, page Mon compte) : avatar + nom ou indicatif, menu (Mon compte, Favoris, Personnaliser, Formation, Déconnexion). Non connecté : bouton « Compte » ; sur mobile, seule la pastille s'affiche. Script partagé : `site/account.js` (`window.TMW`).
- **Page `/account/`** : Profil (nom, indicatif, avatar), **Personnalisation**, Favoris et historique, Formation (progression et attestations), Données et sécurité (export JSON, mot de passe, suppression).
- **Overall de personnalisation** : thème (auto/clair/sombre), langue, **couleur d'accent** (olive, ambre, bleu grille, rouge, violet, sable), **taille du texte** (4 niveaux), police (charte / système / sérif), **contraste élevé**, animations réduites, densité, vue par défaut de la bibliothèque, et **réglages par défaut de la carte** (unités, papier, orientation, échelle, étiquettes, encre, ombrage, courbes). Appliqué avant l'affichage par `site/prefs.js` (copie locale `tmw_prefs`, pas de clignotement) ; styles dans `site/brand/prefs.css`. Le thème et la langue choisis avec les boutons d'en-tête sont aussi mémorisés dans le compte.
- **Carte** : section « Favoris et historique » — *Enregistrer cette vue* (nom libre ; mémorise réglages, pages sélectionnées, centre et zoom), rouvrir un favori rétablit tout ; historique automatique (recherches, PDF, impressions, exports Garmin/ATAK) ; « Définir ces réglages comme mes valeurs par défaut ». Les liens `/map/#s=…&v=lon,lat,zoom` sont aussi acceptés.
- **Bibliothèque** : étoile « Favori » sur chaque document, « Mes favoris » en filtre, « Ouverts récemment ».
- **Sans compte** : favoris et historique restent dans le navigateur (`tmw_items`) et sont **fusionnés dans le compte à la connexion** (rien n'est écrasé côté serveur ; si le compte a déjà des préférences, elles priment).
- **Serveur** : `api/account.js`, tables `learner_prefs` et `learner_items` (suppression en cascade avec le compte), routes `/api/me/session|data|prefs|items/<type>|import|export`. Tout est validé : liste blanche des préférences, longueurs, liens de carte limités à `#s=…`, plafonds (200 favoris carte, 300 favoris bibliothèque, 100 entrées d'historique par type, sans doublons).
- **Vie privée** : l'historique reste dans le compte, effaçable en un clic ; l'export JSON donne tout ce que le serveur conserve ; la suppression du compte efface préférences, favoris et historique. À la déconnexion, les préférences en cache sont retirées de l'appareil.
- **Tests** : `node --no-warnings test/account.test.js` (API) et `node test/account.e2e.js` (Chromium : inscription, personnalisation, favoris carte/bibliothèque, fusion locale).
- **Limites** : le texte agrandi s'applique aux panneaux de la carte, pas au canvas ; le thème clair/sombre ne s'applique pas à l'interface de la carte (papier clair). L'interface du MOOC garde son propre bouton de compte. Le style de carte externe et Nominatim n'ont pas pu être testés dans le bac à sable (sans réseau).

## v17 — E-mails, MOOC en anglais, administration par compte (2.5.0)

**1. E-mails (SMTP)** — vérification de l'adresse et réinitialisation du mot de passe.
- Activés **seulement si** `SMTP_HOST` **et** `PUBLIC_URL` (adresse publique du site, ex. `https://tactx.example.org`, utilisée dans les liens) sont définis dans `.env`. Sinon tout fonctionne comme avant, sans e-mail.
- Variables : `SMTP_HOST`, `SMTP_PORT` (587 par défaut), `SMTP_SECURE` (`1` = TLS direct, port 465 ; sinon STARTTLS), `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `MAIL_REQUIRE_VERIFIED=1` (facultatif : exiger l'adresse confirmée pour passer l'examen ; c'est toujours le cas quand le courrier est actif). Avancé : `SMTP_TIMEOUT_MS`, `SMTP_TLS_VERIFY=0` (déconseillé), `SMTP_ALLOW_PLAIN=1` (réseau interne seulement).
- Liens signés (HMAC), placés dans le **fragment** de l'URL (non journalisés par les serveurs) : confirmation valable 72 h ; réinitialisation valable 1 h et **à usage unique** (elle s'invalide dès que le mot de passe change). Réponse identique que le compte existe ou non (pas d'énumération) ; limites : 3 renvois de confirmation par heure et par compte, 8 demandes de réinitialisation par heure et par IP.
- Administration → Système : état du courrier et **envoi d'un message de test**. Les e-mails sont envoyés en français ou en anglais selon la langue choisie.
- **Limite** : testé avec un faux serveur SMTP (STARTTLS, AUTH, TLS direct), pas avec un fournisseur réel ; le délai de livraison et les filtres anti-spam (SPF, DKIM, DMARC de votre domaine) dépendent de votre fournisseur.

**2. Administration = un compte comme les autres.** Le portail n'a plus de mot de passe propre : l'administrateur utilise la connexion commune ; son rôle `admin` lui ouvre l'API d'administration (401 si non connecté, 403 si compte ordinaire). Un admin peut promouvoir ou rétrograder un apprenant (onglet Apprenants) ; **le dernier administrateur ne peut être ni rétrogradé ni supprimé**. Variables : `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Migration : sur une base existante, l'ancien mot de passe administrateur n'est plus utilisé : le compte `ADMIN_EMAIL` est créé (ou promu s'il existe déjà) au démarrage.

**3. MOOC en anglais.** Les 14 modules, 42 leçons, 163 questions et le glossaire sont traduits (`content/mooc.en/*.json`, assemblés dans `content/mooc.en.json` par `node tools/build-mooc.js`, qui vérifie la structure et régénère `site/mooc/course.en.json`). La traduction ne contient que du texte : identifiants, ordre des options, bonnes réponses, seuils et tirages d'examen viennent du cours français, donc **la correction est identique dans les deux langues**. Sélecteur FR/EN dans l'en-tête du MOOC (même réglage `tmw_lang` que le reste du site, mémorisé dans le compte) ; l'interface est traduite par `site/mooc/en.js`.
- **Tests** : `node --no-warnings test/mail.test.js` et `test/mooc-en.test.js` (structure, synchro, couverture de chaque libellé de l'interface, correction identique).
- **Limites** : traduction rédigée sans relecture par un traducteur professionnel (terminologie militaire/secourisme à valider par un relecteur pour un usage de formation officielle) ; le PDF/la page d'attestation restent en français côté serveur ; les messages d'erreur rares non listés dans `en.js` restent en français.

## v17.1 — Accueil visuel (2.5.1)

La page d'accueil est réorganisée : hero court, trois cartes illustrées (Carte, Bibliothèque, Formation), tuiles d'icônes, trois gestes, formation, puis nouveautés (les 3 dernières, « Voir toutes » pour le reste) et contact. Les sections de fond (contexte, objectifs, solution, histoire, bibliothèque, calendrier, budget, équipe, risques) sont dans un **« Dossier du projet » replié** ; il s'ouvre tout seul quand on clique un lien du menu (Contexte, Solution, Budget…) ou qu'on arrive sur une adresse `/#budget`. Textes courts FR/EN dans `site/site.js` (objet `V`), styles en fin de `site/style.css`, illustrations en SVG dessinés en code (aucune image à charger). Le texte du hero se modifie toujours dans Administration → Contenu ; l'accroche par défaut est plus courte (`content/default.json`) — une base existante garde le texte déjà enregistré, d'où une limite visuelle à 3 lignes.

## v18/v19 — Application Android autonome (2.7.0)

Le dossier **`android-app/`** contient une application Android (Capacitor 7) **100 % autonome : aucun serveur TACTX n'est nécessaire**. L'APK embarque l'accueil, la carte TACTX MAP, la bibliothèque (catalogue), la formation FR/EN, les comptes et l'administration, et **exécute le vrai code de l'API (`api/*.js`) dans l'application** (service worker + SQLite WASM, base conservée dans IndexedDB). Compilation : `cd android-app && ./build-apk.sh` (Windows : `build-apk.bat`) ; APK dans `android/app/build/outputs/apk/debug/`. Guide : **`android-app/README-ANDROID.md`**. Le mode « serveur distant » reste possible avec `TACTX_URL`.
- **Mode local** (`LOCAL_APP=1`, uniquement dans l'app) : le premier compte créé est administrateur ; pas d'import de PDF (pas d'OCR), la bibliothèque est un catalogue ; pas d'envoi d'e-mail ni de formulaire de contact. Les tuiles de carte passent par un cache : il faut du réseau pour les zones jamais vues.
- **Tests** : `cd android-app && npm install && npm run www && npm run test:local` (15 vérifications dans Chromium). Le code serveur reste testé par `npm test`.
- **Limites** : pas compilé ni testé sur téléphone ici (pas de SDK Android) ; données uniquement sur le téléphone (sauvegarde via l'export de compte) ; Android 10 minimum.

## v20 — Illustrations et icône Nothing (2.8.0)

- **`site/illus.js`** : 16 illustrations au trait en SVG en ligne (`TMW_ILL.make("compass")`, ou `data-ill="compass"` dans le HTML), thème clair/sombre automatique via les variables de la charte. Utilisées pour chaque module de la formation (a1…b7), l'examen/attestation, la bibliothèque, le compte et l'accueil.
- **Icône Android** : `android-app/local/make-icon.py` régénère l'icône (plaque sombre, courbes de niveau et cadre de carte en blanc, point rouge ; calque monochrome pour les icônes thématiques Android 13+) et l'écran de démarrage.
- **Android** : contenu décalé sous la barre d'état et l'encoche caméra ; le service worker sert lui-même tous les fichiers du site (correctif des pages sans style).

## v21 — Newsletter et e-mails (2.9.0)

- **Newsletter** (`api/newsletter.js`, onglet « Newsletter » de l'administration) : rédaction FR/EN, aperçu exact (HTML + texte), test, envoi progressif (`NEWSLETTER_PER_MIN`), reprise après arrêt, relance des échecs, historique, export CSV, ajout manuel d'abonnés (avec attestation de consentement).
- **Abonnements** : formulaire sur l'accueil (`site/news.js`), case dans *Mon compte*, double confirmation par e-mail, pages `/newsletter/?confirm=` et `?unsub=`, désabonnement en un clic (`List-Unsubscribe` + `List-Unsubscribe-Post`). Un désabonné n'est jamais réinscrit par l'administrateur.
- **SMTP** : `api/mail.js` gère maintenant les messages multipart (texte + HTML) et les en-têtes personnalisés. Mot de passe oublié et confirmation d'adresse (déjà présents) partagent la même configuration. Guide : **`TUTO-smtp.md`**.
- Sans `SMTP_HOST` et `PUBLIC_URL` (dont l'application Android autonome), la newsletter est masquée.
- **Tests** : `test/newsletter.test.js` (npm test) et `test/newsletter.e2e.js` (Chromium).

## v21.1 — Newsletter à la charte et SMTP intégré (2.9.1)
- Newsletter redessinée : en-tête TACTX MW, illustration au choix (16 PNG dans `site/brand/email/`, régénérables avec `tools/make-email-assets.js`), titre, encadrés (`> note`), séparateurs (`---`), boutons (`[[Texte]](url)`), échelle graphique, pied sombre. Version texte brut jointe.
- Service Docker `smtp` (Postfix + DKIM, profil facultatif) : `docker compose --profile smtp up -d`. Réglages dans `.env.example`, procédure DNS dans `TUTO-smtp.md`. Non testé ici (pas de démon Docker ni de réseau sortant).

## v21.2 — Robustesse (2.9.2)
- Les erreurs de connexion SMTP survenant entre deux lectures ne peuvent plus faire planter l'API ; erreurs non interceptées journalisées (`docker compose logs api`).
- nginx re-résout l'adresse de l'API toutes les 5 s (au lieu de 60 s) : après un redémarrage de l'API, le « 502 » dure beaucoup moins longtemps.

## v22 — Veille de stage (2.10.0)
- Page privée `/stage/` (admin seulement, non liée, `noindex`, absente de l'app Android) : lit France Travail et Adzuna (API, clés gratuites), des flux RSS et des pages web publiques ; note les offres (stage, thème R&T, niveau BAC+3, dates par rapport à la fenêtre 15/03→11/06/2027 ± marge) ; base intégrée sans doublon ; suivi des candidatures ; récapitulatif et relances par e-mail via le SMTP. Guide : `TUTO-stage.md`.
- Testé avec de faux serveurs ; les vrais services n'ont pas pu être appelés depuis l'environnement de développement.
