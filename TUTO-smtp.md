# Tutoriel — e-mails (mot de passe oublié, confirmation) et newsletter

TACTX MW envoie des e-mails par **SMTP** pour :
- la **réinitialisation du mot de passe** (« Mot de passe oublié ») et la **confirmation d'adresse** à l'inscription ;
- la **newsletter**, rédigée et envoyée depuis l'administration (onglet **Newsletter**).

Tout s'active en renseignant 5 variables dans `.env`. Sans elles, le site fonctionne comme avant et la newsletter est simplement masquée.

## Ne pas envoyer depuis votre PC
Un serveur SMTP « maison » est une mauvaise idée : les fournisseurs d'accès bloquent le port 25, votre adresse IP de box est classée « résidentielle » donc suspecte, et sans enregistrements DNS propres vos messages finissent en spam. Utilisez un **service d'envoi** (relais SMTP) et authentifiez votre domaine `tactx.dev`.

## Option A — Serveur SMTP intégré au Docker (Postfix + DKIM)
Un service `smtp` est fourni dans `docker-compose.yml` (profil facultatif). L'API lui parle sur le réseau interne, sans identifiant ; il signe les messages en DKIM. **Il n'a pas pu être testé dans l'environnement de développement** (pas de démon Docker ni de réseau sortant) : faites l'étape « Tester » ci-dessous.

1. Dans `.env` :
```
SMTP_HOST=smtp
SMTP_PORT=25
SMTP_TLS_VERIFY=0
SMTP_USER=
SMTP_PASS=
MAIL_FROM=TACTX MW <newsletter@tactx.dev>
PUBLIC_URL=https://tactx.dev
SMTP_DOMAIN=tactx.dev
SMTP_HOSTNAME=mail.tactx.dev
```
2. Démarrez : `docker compose --profile smtp up -d --build`
3. Récupérez la clé DKIM : `docker compose logs smtp | grep -i -A3 dkim` (ou le fichier `mail.txt` dans le volume `tactx-dkim`). Publiez-la dans Cloudflare : TXT `mail._domainkey` = contenu `v=DKIM1; k=rsa; p=…`.
4. Autres enregistrements DNS (nuage gris « DNS only ») :
| Type | Nom | Contenu |
|---|---|---|
| TXT | `@` | `v=spf1 ip4:VOTRE_IP_PUBLIQUE ~all` (ou `include:` de votre relais) |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:contact@tactx.dev` |
| A | `mail` | VOTRE_IP_PUBLIQUE (nuage gris) |
5. **Envoi direct** (sans relais) : il faut que votre fournisseur autorise le port 25 sortant (testez : `docker compose exec smtp sh -c "nc -vz gmail-smtp-in.l.google.com 25"`), que le **PTR/rDNS** de votre IP soit `mail.tactx.dev` (réglage chez le fournisseur d'accès), et une IP fixe. Sur une box grand public c'est rarement réuni : les messages sont alors refusés ou classés en spam.
6. **Envoi via un relais (recommandé)** : gardez le service `smtp` mais faites-le relayer chez Brevo & co. :
```
SMTP_RELAYHOST=[smtp-relay.brevo.com]:587
SMTP_RELAY_USER=votre-identifiant
SMTP_RELAY_PASS=votre-cle-smtp
```
Vous gardez un seul réglage côté TACTX et la délivrabilité du relais. Les enregistrements SPF/DKIM sont alors ceux du relais (étape 2 de l'option B).

Le port 25 du service n'est **jamais publié** sur l'extérieur : seul l'API y accède. Fournisseurs et limites : voir plus bas.

## Option B — Service d'envoi externe (le plus simple)
Renseignez directement l'hôte du service dans l'API, sans lancer le profil `smtp`.

## Choisir un service (vérifiez les offres actuelles sur leur site)
| Service | Pour qui | Remarques |
|---|---|---|
| **Brevo** (ex-Sendinblue) | Le plus simple pour une newsletter | Offre gratuite avec un plafond quotidien d'envois ; relais SMTP, authentification du domaine guidée |
| **Gmail / Google Workspace** | Tests et très petits volumes | Mot de passe d'application obligatoire (validation en deux étapes) ; limites quotidiennes basses ; l'expéditeur doit être votre adresse |
| **Mailjet, SMTP2GO, Resend, Amazon SES, OVH** | Alternatives | Même principe : vous obtenez un hôte, un port, un identifiant et un mot de passe/clé SMTP |

Les exemples ci-dessous utilisent Brevo ; adaptez l'hôte et les identifiants pour un autre service.

## Étape 1 — Créer le compte et récupérer les identifiants SMTP
1. Créez un compte chez le service (Brevo : brevo.com).
2. Dans les paramètres, section **SMTP & API → SMTP**, notez :
   - **Serveur** : `smtp-relay.brevo.com`, **port** : `587`
   - **Identifiant** : l'adresse de connexion du compte
   - **Mot de passe** : générez une **clé SMTP** (ce n'est pas le mot de passe du compte)

## Étape 2 — Authentifier votre domaine (obligatoire pour ne pas finir en spam)
Dans le service, ajoutez votre domaine `tactx.dev` (Brevo : *Senders, domains & dedicated IPs → Domains*). Il vous donne des enregistrements DNS à créer : **SPF**, **DKIM** (et un code de vérification).

Dans Cloudflare : *votre domaine → DNS → Records → Add record*, puis recopiez chaque enregistrement tel quel (type, nom, valeur). Pour les enregistrements de type **CNAME** ou **TXT** liés à l'envoi, laissez le nuage sur **DNS only** (gris), jamais « Proxied ».

Ajoutez aussi un enregistrement **DMARC** minimal :
| Type | Nom | Contenu |
|---|---|---|
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:contact@tactx.dev` |

(Passez à `p=quarantine` plus tard, quand tout fonctionne.) Attendez la validation (quelques minutes à quelques heures) : le service affiche « domaine authentifié ».

## Étape 3 — Renseigner `.env`
```
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=votre-identifiant
SMTP_PASS=votre-cle-smtp
MAIL_FROM=TACTX MW <newsletter@tactx.dev>
PUBLIC_URL=https://tactx.dev
NEWSLETTER_PER_MIN=40
NEWSLETTER_FOOTER=TACTX MW — contact@tactx.dev
MAIL_REQUIRE_VERIFIED=1
```
- `SMTP_SECURE=false` avec le port **587** = STARTTLS (cas général). Pour le port **465**, mettez `SMTP_SECURE=true`.
- `MAIL_FROM` doit utiliser **votre domaine authentifié** (étape 2).
- `PUBLIC_URL` est obligatoire : c'est lui qui construit les liens des e-mails (confirmation, désabonnement).
- `MAIL_REQUIRE_VERIFIED=1` : l'examen de la formation exige une adresse confirmée ; mettez `0` pour ne pas l'exiger.
- `NEWSLETTER_PER_MIN` : cadence d'envoi ; restez sous les limites de votre offre.
- `NEWSLETTER_FOOTER` : mention d'expéditeur ajoutée au pied de chaque newsletter (nom, adresse postale éventuelle).

Appliquez : `docker compose up -d --force-recreate api`.

## Étape 4 — Tester
1. Connectez-vous à `https://tactx.dev/admin/` → **Système** → **E-mails** → saisissez votre adresse → « Envoyer un e-mail de test ». Il doit arriver en boîte de réception (regardez aussi les indésirables la première fois).
2. **Mot de passe oublié** : depuis `https://tactx.dev/account/` (déconnecté) → « Mot de passe oublié » → votre adresse → ouvrez le lien reçu.
3. Testez la délivrabilité sur mail-tester.com : envoyez-vous un test (onglet Newsletter → « Envoyer un test ») à l'adresse qu'ils donnent ; visez 9/10 ou plus.

## Envoyer une newsletter
Administration → onglet **Newsletter** :
1. **+ Nouvelle newsletter** : objet et texte en **français** et en **anglais** (chaque abonné reçoit la version de sa langue ; si elle est vide, l'autre). Mise en forme : `## Titre`, `- liste`, `**gras**`, `[texte](https://lien)`, `> remarque` (encadré), `---` (séparateur), `[[Texte du bouton]](https://lien)` (bouton). Choisissez aussi l'**illustration** de l'en-tête (boussole, carte, abri, feu…).
2. **Aperçu FR / EN** : rendu exact du message. **Envoyer un test** à votre adresse.
3. **Envoyer aux abonnés…** : confirmation, puis envoi progressif à la cadence `NEWSLETTER_PER_MIN`. Le suivi s'affiche en direct ; en cas d'arrêt du serveur, l'envoi est marqué « Interrompue » et **Reprendre** n'envoie qu'aux personnes restantes.
4. L'historique garde chaque envoi (réussites, échecs). Un envoi partiel peut être relancé : seuls les échecs sont retentés.

**Abonnés** : ils s'inscrivent depuis l'accueil (formulaire « La newsletter »), ou en cochant la case dans *Mon compte*, avec **confirmation par e-mail** (double opt-in). Vous pouvez aussi ajouter des adresses à la main (case « ont donné leur accord » obligatoire) et exporter la liste en CSV. Chaque message contient un lien de désabonnement et l'en-tête « List-Unsubscribe » (désabonnement en un clic dans Gmail, Apple Mail…). Un désabonné n'est jamais réinscrit par l'administration.

## Bonnes pratiques et cadre légal (informations générales, pas un avis juridique)
- N'écrivez qu'aux personnes qui **ont consenti** (le double opt-in en garde la trace : date de confirmation dans la liste). Ne collez pas d'adresses achetées ou récupérées ailleurs.
- Identifiez l'expéditeur (`NEWSLETTER_FOOTER`) et gardez le lien de désabonnement : c'est ce qu'exigent le RGPD et la réglementation sur la prospection par e-mail (en France : CNIL, LCEN).
- Mentionnez l'envoi de newsletters dans votre politique de confidentialité ; une demande de suppression d'abonné se fait avec le bouton **Supprimer** de la liste.
- Montez en cadence progressivement avec un nouveau domaine.

## Dépannage
| Symptôme | Cause probable |
|---|---|
| « Courrier non configuré » dans l'admin | `SMTP_HOST` ou `PUBLIC_URL` vide : relisez `.env` et relancez l'API |
| Test refusé : `SMTP 535` | Identifiant ou clé SMTP erronés (utilisez la clé SMTP, pas le mot de passe du compte) |
| `SMTP 550 … not authorized / sender` | `MAIL_FROM` n'utilise pas un domaine ou une adresse validés chez le service |
| « Le serveur n'offre pas STARTTLS » | Mauvais port : 587 (`SMTP_SECURE=false`) ou 465 (`SMTP_SECURE=true`) |
| Tout arrive en spam | SPF/DKIM/DMARC absents ou non validés ; contenu trop publicitaire ; nouveau domaine (montez en charge doucement) |
| Les liens des e-mails pointent vers une mauvaise adresse | `PUBLIC_URL` incorrect (doit être `https://tactx.dev`, sans `/` final) |
| `docker compose logs api` | Les erreurs d'envoi y sont journalisées (« e-mail non envoyé : … ») |

## Application Android
- **Mode connecté** (`build-apk-connecte`) : tout fonctionne comme sur le site, la newsletter et le mot de passe oublié passent par votre serveur.
- **Mode autonome** (serveur embarqué) : pas de courrier, donc ni mot de passe oublié ni newsletter ; la page d'inscription à la newsletter est masquée.
