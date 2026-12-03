<div align="center">

[README](README.md) · [Journal des versions](CHANGELOG.md) · [Licence MIT](LICENSE)

<img src="docs/logo.svg" alt="TACTX" width="96" height="96">

# TACTX MW / TACTX MAP

**Des cartes de terrain exactes, et une bibliothèque de référence.**

Un générateur de cartes topographiques imprimables, auto-hébergé, qui fonctionne chez vous et même hors ligne.

[**Ouvrir le site**](https://hugo-diniz.github.io/tactx-map/) · Version **2.10.2**

</div>

## Fonctionnalités

- Générez des cartes topographiques en **PDF** (US Letter, A4, A3) ou en **KMZ**, du 1:5 000 au 1:250 000
- Grille MGRS, relief, courbes de niveau, déclinaison magnétique, cartouche et QR code
- Une **bibliothèque de PDF** avec recherche plein texte et OCR
- Une formation **TACTX Field** : 14 modules, exercices, examen et attestation, en français et en anglais
- Un compte unique pour tout le site, une newsletter, une administration complète
- Vos données restent chez vous : tout tourne avec Docker, sans service externe obligatoire
- Une **application Android autonome** et une version web autonome sur GitHub Pages

## Captures d'écran

<p align="center">
  <img src="docs/screenshots/accueil.png" alt="Accueil" width="48%">
  <img src="docs/screenshots/formation.png" alt="Formation" width="48%">
</p>
<p align="center">
  <img src="docs/screenshots/bibliotheque.png" alt="Bibliothèque" width="48%">
</p>

## Les pages du site

| Adresse | Contenu |
|---|---|
| `/` | Page de présentation du projet |
| `/map/` | **TACTX MAP** : choisir une échelle, poser des pages sur la carte, exporter un **PDF US Letter / A4 / A3** (grille MGRS, relief, courbes, cartouche, déclinaison, QR code) ou un **KMZ** Garmin / ATAK. Fonctionne aussi hors ligne, avec GPX/KML, mesure et assemblage |
| `/library/` | Bibliothèque de PDF : recherche plein texte, étiquettes, import avec **OCR** |
| `/mooc/` | Formation **TACTX Field** (14 modules, exercices, examen de 60 questions, attestation PDF avec QR de vérification), en français et en anglais |
| `/account/` | Compte unique pour tout le site : préférences, favoris, historique, progression |
| `/admin/` | Administration (compte administrateur) : contenus, bibliothèque, comptes, système, **newsletter** |
| `/newsletter/` | Inscription, confirmation et désabonnement |
| `/stage/` | **Veille de stage** privée (administrateur uniquement, non référencée) |

Autres points : thème clair/sombre, interface FR/EN, charte graphique TACTX Field, aucune dépendance côté serveur (API en Node 22 + SQLite intégré).

## Démarrage rapide

Prérequis : **Docker** (avec Compose) et un navigateur récent.

```bash
git clone https://github.com/hugo-diniz/tactx-map.git
cd tactx-map
cp .env.example .env          # puis éditez .env (voir ci-dessous)
docker compose up -d --build
```

Ouvrez **http://localhost**. Arrêt : `docker compose down` (les données restent dans les volumes Docker).

**Compte administrateur** : à la première utilisation, l'API crée `admin@tactx.local`. Son mot de passe est `ADMIN_PASSWORD` du fichier `.env` ; s'il est vide, un mot de passe aléatoire est affiché par `docker compose logs api`. Connectez-vous comme n'importe quel utilisateur sur `/account/` : le rôle administrateur donne accès à `/admin/` et `/stage/`.

> Le fichier `.env` contient des secrets : il est exclu de Git (`.gitignore`), ne le publiez jamais.

## Configuration (`.env`)

| Variable | Rôle |
|---|---|
| `ADMIN_PASSWORD` | Mot de passe de l'administrateur (sans guillemets, éviter `$`) |
| `HTTP_PORT` | Port HTTP local (80 par défaut) |
| `PUBLIC_URL` | Adresse publique (ex. `https://tactx.dev`) : liens des e-mails, QR des attestations |
| `MAX_PDF_MB`, `OCR_MAX_PAGES` | Limites d'import de PDF |
| `BACKUP_EVERY_H`, `BACKUP_KEEP` | Sauvegardes automatiques de la base (fréquence, nombre conservé) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Serveur d'envoi d'e-mails (confirmation d'adresse, mot de passe oublié, newsletter) |
| `SMTP_DOMAIN`, `SMTP_HOSTNAME`, `SMTP_RELAYHOST`, `SMTP_RELAY_USER`, `SMTP_RELAY_PASS`, `SMTP_TLS_VERIFY` | Serveur SMTP intégré (Postfix + DKIM) et relais |
| `NEWSLETTER_PER_MIN`, `NEWSLETTER_FOOTER` | Cadence d'envoi et mention d'expéditeur de la newsletter |
| `FRANCETRAVAIL_ID`, `FRANCETRAVAIL_SECRET`, `ADZUNA_ID`, `ADZUNA_KEY`, `STAGE_TO` | Veille de stage (clés gratuites, facultatives) |
| `CLOUDFLARE_TUNNEL_TOKEN` | Jeton du tunnel Cloudflare (profil `tunnel`) |

Toutes les variables sont facultatives sauf le choix d'un mot de passe administrateur conseillé. Sans SMTP, le site fonctionne : seuls l'e-mail et la newsletter sont désactivés.

## Services Docker

| Service | Rôle | Démarrage |
|---|---|---|
| `web` | nginx : site, carte, cache de tuiles | toujours |
| `api` | API Node 22 + SQLite : comptes, bibliothèque, formation, newsletter, veille | toujours |
| `smtp` | Postfix + DKIM (serveur d'envoi intégré) | `docker compose --profile smtp up -d` |
| `cloudflared` | Tunnel Cloudflare vers votre domaine | `docker compose --profile tunnel up -d` |

## Guides pas à pas

- **[Tunnel Cloudflare](TUTO-cloudflare-tunnel.md)** : publier le site sur votre domaine sans ouvrir de port.
- **[E-mails, newsletter et SMTP](TUTO-smtp.md)** : Brevo ou serveur intégré, DNS (SPF, DKIM, DMARC), rédaction d'une newsletter.
- **[Veille de stage](TUTO-stage.md)** : sources, notes des offres, suivi des candidatures, e-mails de synthèse.
- **[Application Android](android-app/README-ANDROID.md)** : application autonome ou connectée à votre serveur, compilation de l'APK.

## Site sur GitHub Pages

Le site est publié automatiquement sur **https://hugo-diniz.github.io/tactx-map/** (workflow `.github/workflows/pages.yml`, à chaque mise à jour de `main`).

C'est la **version autonome** (celle de l'application Android) : le serveur TACTX tourne dans le navigateur du visiteur, et ses comptes, favoris et progression restent sur son appareil. Le premier compte créé y est administrateur de son propre navigateur.
Ne sont pas disponibles : newsletter, envoi d'e-mails, veille de stage et partage entre visiteurs. Pour tout cela, utilisez la version Docker.

Activation (une seule fois) : dépôt GitHub → **Settings → Pages → Source : GitHub Actions**.

## Application Android

Application **autonome** : le site et un serveur embarqué tournent sur le téléphone, avec sa propre base de données ; aucune donnée ne quitte l'appareil. Une variante **connectée** (`build-apk-connecte`) ouvre votre serveur à la place. La newsletter, l'envoi d'e-mails et la veille de stage n'existent pas dans la version autonome. Détails dans [README-ANDROID.md](android-app/README-ANDROID.md).

## Développement et tests

Sans Docker (Node 22 requis) :

```bash
npm install                  # dépendances de test
npm run dev                  # serveur local : http://localhost:8080 (admin : dev-password-123)
npm test                     # tests unitaires et d'API (géométrie, PDF, i18n, API, formation, comptes, e-mails, newsletter, veille)
npm i -D playwright          # une fois, pour les tests de bout en bout
node test/stage.e2e.js       # exemple de test de bout en bout (Chromium) ; voir aussi test/*.e2e.js
```

Organisation du dépôt :

```
api/            API Node (server, db, comptes, formation, bibliothèque, mail, newsletter, veille de stage)
site/           site statique : accueil, admin, bibliothèque, formation, compte, newsletter, stage
web/            générateur de cartes TACTX MAP (/map/)
content/        contenus éditables de l'accueil et de la formation (FR/EN)
android-app/    application Android (Capacitor) et serveur embarqué
tools/          outils de génération (formation, bibliothèque, illustrations d'e-mails)
test/           tests
docs/           historique technique détaillé
```

## Sécurité et confidentialité

- Mots de passe hachés (scrypt) ; sessions signées ; écritures API en JSON uniquement.
- Les pages d'administration et de veille de stage ne renvoient aucune donnée sans compte administrateur ; `/stage/` n'est liée depuis aucune page et exclue des moteurs de recherche.
- La newsletter exige un consentement (double confirmation) et propose un désabonnement en un clic.
- La veille de stage respecte les `robots.txt`, limite sa cadence et refuse les adresses du réseau privé.
- Signaler une faille : ouvrez une *issue* sans détails sensibles ou contactez le mainteneur.

## Limites connues

- Les fonds de carte et le relief viennent de services externes (OpenStreetMap et autres) : Internet est nécessaire pour la carte, sauf cache hors ligne.
- L'envoi direct d'e-mails depuis un domicile échoue souvent (port 25 bloqué, mauvaise réputation d'IP) : utilisez un relais comme Brevo.
- L'application Android n'a pas été validée sur tous les modèles de téléphone.

## Licence

[MIT](LICENSE) © 2026 Hugo Diniz.
