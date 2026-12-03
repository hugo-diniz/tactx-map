# Veille de stage — page privée `/stage`

Une page réservée à l'administrateur qui surveille des sources d'offres, **note** chaque offre pour un stage de **BUT R&T 3ᵉ année** (15 mars → 11 juin 2027, avec marge), les garde dans la base du Docker (aucun doublon), vous suit de la candidature à la relance, et vous envoie un **récapitulatif par e-mail** via votre SMTP (Brevo).

## Accéder à la page
- Adresse : `https://tactx.dev/stage/` — **aucun lien** ne y mène depuis le site, elle est exclue des moteurs de recherche (`noindex`) et absente de l'application Android.
- Connectez-vous d'abord avec le compte administrateur sur `https://tactx.dev/account/`, puis ouvrez l'adresse. Sans connexion, la page n'affiche qu'un écran d'accès et **l'API ne renvoie aucune donnée**.

## Mise en route (10 minutes)
1. **Clés gratuites** (facultatives mais recommandées — c'est ce qui trouve le plus d'offres) à mettre dans `.env` :
   - **France Travail** : créez un compte sur `francetravail.io`, créez une « application », abonnez-la à l'API « Offres d'emploi » et copiez l'identifiant et la clé secrète → `FRANCETRAVAIL_ID`, `FRANCETRAVAIL_SECRET`.
   - **Adzuna** : compte sur `developer.adzuna.com` → `ADZUNA_ID`, `ADZUNA_KEY`.
   - Puis `docker compose up -d --build`. (Les noms exacts des menus changent parfois : suivez la documentation de chaque service.)
2. Page `/stage/` → onglet **Réglages** : votre adresse e-mail, les dates (déjà 15/03/2027 → 11/06/2027), la marge (21 jours), vos villes, vos mots-clés ; cochez **Veille automatique activée**, enregistrez.
3. Onglet **Sources** : activez France Travail / Adzuna (si les clés sont là) et ajoutez les **pages carrières** d'entreprises qui vous intéressent (voir plus bas), puis **Tester** chaque source.
4. **Lancer la veille maintenant**, puis **Envoyer un e-mail de test** pour voir le récapitulatif. Ensuite, la veille repasse toute seule toutes les 3 h (réglable).

## Sans clé : HelloWork, entreprises de la défense, PASS
Onglet **Sources → « Sources prêtes à l'emploi »** : un clic ajoute HelloWork (4 recherches réseaux / systèmes / cyber), PASS (fonction publique), Safran et Aerocontact (aéronautique et défense). Cliquez ensuite sur **Tester** pour chacune : **je n'ai pas pu les appeler depuis l'environnement de développement**, et les sites changent parfois leurs adresses de recherche.
- **Si le test affiche « Exclu par le robots.txt » ou « HTTP 403 »** : le site refuse les robots. La veille n'insiste pas (elle respecte cette règle). Créez alors l'**alerte e-mail** du site avec la même recherche, et collez dans « Ajouter une offre trouvée ailleurs » celles qui vous intéressent.
- **PASS** (Place de l'apprentissage et des stages) : ouvrez le site, filtrez *Stage* + domaine informatique / réseaux, copiez l'adresse de la liste obtenue, puis remplacez celle de la source (ou ajoutez-la comme nouvelle page).
- **Défense** (Thales, Naval Group, MBDA, KNDS, Dassault, Airbus Defence and Space, Safran, Arquus…) : je n'ai pas d'adresse vérifiée pour chacun. Pour une entreprise : ouvrez sa page carrières, filtrez sur *Stage* (et *France*), copiez l'adresse de la liste, puis *Ajouter une page ou un flux* ; dans « Réglages avancés », cochez « Cette page ne liste déjà que des stages » et, si les offres ont toutes une adresse du type `/offres/…`, renseignez ce motif. Beaucoup de sites carrières affichent leurs offres par JavaScript : la veille ne les voit pas (le test dit « 0 lue »). Dans ce cas, prenez leur **flux RSS** s'il existe, ou leur alerte e-mail.
- Plusieurs pages de résultats : mettez `{page}` dans l'adresse (ex. `…&p={page}`) et réglez « Pages à lire ».

## Ce que la veille fait — et ne fait pas
- Elle lit **France Travail** et **Adzuna** (API officielles), les **flux RSS** et les **pages web publiques** que vous ajoutez. Pour les pages, elle cherche les données structurées « JobPosting » (que beaucoup de sites d'offres publient) ou, à défaut, les liens dont le texte contient « stage ».
- Elle **ne lit pas** LinkedIn, Indeed, Welcome to the Jungle, JobTeaser, Glassdoor… : leurs conditions d'utilisation l'interdisent et ils bloquent les robots. Pour ces sites, créez leurs **alertes e-mail** à votre adresse, et quand une offre vous plaît, collez son lien dans « Ajouter une offre trouvée ailleurs » : elle entre dans le suivi.
- Elle est **polie** : pause entre les requêtes, 12 pages de détail au plus par passage, respect du `robots.txt`, adresses privées refusées (pas d'accès à votre réseau interne).
- **Aucun résultat n'est garanti** : une offre absente des sources lues ne sera pas vue. Pensez aussi au portail de stages de votre IUT, à votre réseau, aux candidatures spontanées et aux salons.

## La note sur 100
Stage dans le titre +30 · thème réseaux / télécoms / cyber / systèmes (jusqu'à +40) · vos mots-clés (jusqu'à +24) · niveau BAC+3 / BUT +12 (BAC+4/5 −25) · **dates compatibles** avec votre fenêtre ± marge +20 (hors période −30, non précisées 0) · ville souhaitée +8. Les alternances, CDI/CDD et offres sans mention de stage sont écartés. Le détail est affiché sous chaque offre. Tout est réglable : « Score minimum gardé » (25) et « Score minimum pour l'e-mail » (40) ; baissez-les si vous voulez tout voir.

## Suivi des candidatures
Changez le statut de chaque offre (Intéressé → Postulé → Entretien → Proposition / Refusée), ajoutez des notes. Une candidature « Postulée » depuis plus de 7 jours (réglable) vous revient dans un e-mail **« À relancer »**, une seule fois. Export CSV disponible.

## Ajouter une page d'entreprise
Onglet Sources → *Ajouter une page ou un flux* : collez l'adresse de la page « offres de stage » (ou « carrières ») de l'entreprise, puis **Tester**. Si le test dit « 0 retenue » : la page charge ses offres par JavaScript (non lu), ou aucune ne correspond ; essayez la page d'une offre précise ou un flux RSS s'il existe.

## Limites à connaître
- Le code est testé ici avec de **faux serveurs** (offres, API France Travail/Adzuna, SMTP) : la lecture des **vrais** services n'a pas pu être vérifiée depuis l'environnement de développement. Si une source renvoie une erreur, le message apparaît dans *Sources* et *Journal* ; envoyez-le-moi pour ajustement.
- Une date écrite de façon inhabituelle peut ne pas être comprise : l'offre est alors marquée « Dates non précisées » (jamais écartée pour cela).
- Trois veilles de suite en échec sur toutes les sources déclenchent un e-mail d'alerte.
