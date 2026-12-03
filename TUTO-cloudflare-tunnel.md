# Tutoriel — rendre TACTX MW accessible depuis Android avec Cloudflare Tunnel

**Objectif** : votre Docker reste sur votre PC (la base de données et les comptes sont chez vous), et l'application Android s'y connecte en HTTPS depuis n'importe où, **sans ouvrir de port sur votre box** et sans IP fixe.

```
Téléphone  ──HTTPS──►  Cloudflare  ◄──tunnel sortant──  cloudflared (Docker, sur votre PC)  ──►  TACTX MW (nginx → API → base)
```

## Ce qu'il vous faut
| Élément | Détail |
|---|---|
| Docker + le projet | `docker compose up -d --build` fonctionne déjà chez vous |
| Un **nom de domaine** | ~ 8 à 12 €/an (chez OVH, Gandi, Namecheap, ou directement Cloudflare Registrar). Un tunnel *stable* en a besoin |
| Un compte **Cloudflare** gratuit | cloudflare.com → Sign up. Aucun abonnement nécessaire |
| Le PC allumé | Si le PC s'éteint, le site est inaccessible. Un mini-PC ou un Raspberry Pi 4/5 fait un bon serveur permanent |

> **Sans domaine, pour tester seulement** : voir « Test rapide sans domaine » en bas. L'adresse change à chaque démarrage, donc inutilisable pour l'application.

---

## Étape 1 — Mettre votre domaine sur Cloudflare
1. Tableau de bord Cloudflare → **Add a domain** → saisissez votre domaine (ex. `tactx.dev`) → plan **Free**.
2. Cloudflare affiche **deux serveurs de noms** (ex. `ada.ns.cloudflare.com`). Chez votre registrar (là où vous avez acheté le domaine), remplacez les serveurs de noms par ces deux-là.
3. Attendez que Cloudflare indique **Active** (de quelques minutes à quelques heures).

(Si vous avez acheté le domaine chez Cloudflare, cette étape est déjà faite.)

## Étape 2 — Créer le tunnel
1. Tableau de bord → **Zero Trust** (menu de gauche). Au premier passage, choisissez un nom d'équipe et le plan **Free** (une carte bancaire peut être demandée mais rien n'est débité).
2. **Networks → Tunnels → Create a tunnel**.
3. Type : **Cloudflared** → nom : `tactx` → **Save tunnel**.
4. L'écran « Install and run connectors » affiche une commande contenant un long **jeton** (token) qui commence par `eyJ…`. **Copiez uniquement ce jeton** (la partie après `--token` ou `service install`). Ne le partagez avec personne : il donne accès à votre tunnel.
5. Cliquez **Next** (inutile d'installer quoi que ce soit ici, on le fait avec Docker).

## Étape 3 — Associer une adresse à TACTX MW
Toujours dans l'assistant, onglet **Public Hostname** → **Add a public hostname** :

| Champ | Valeur |
|---|---|
| Subdomain | *(vide)* pour utiliser le domaine tel quel, ou `app`, etc. |
| Domain | votre domaine (ex. `tactx.dev`) |
| Path | *(vide)* |
| Service URL | `http://web:80` (le protocole est dans l'adresse ; **http**, pas https) |

`web` est le nom du conteneur nginx dans le `docker-compose.yml`, et `80` son port interne. Les deux conteneurs sont sur le même réseau Docker, donc `web:80` fonctionne. **Save**.

Votre site sera : `https://tactx.dev` (ou `https://app.tactx.dev` si vous avez mis un sous-domaine).

## Étape 4 — Lancer le tunnel avec Docker
Le fichier `docker-compose.yml` contient déjà un service `cloudflared` (facultatif, désactivé par défaut).

1. Dans le fichier `.env` (à côté de `docker-compose.yml`), ajoutez ou complétez :
   ```
   CLOUDFLARE_TUNNEL_TOKEN=eyJ...le_jeton_copié...
   PUBLIC_URL=https://tactx.dev
   ```
   `PUBLIC_URL` sert aux liens de vérification des attestations et aux e-mails.
2. Démarrez :
   ```bash
   docker compose --profile tunnel up -d
   ```
3. Vérifiez :
   ```bash
   docker compose logs cloudflared | tail
   ```
   Vous devez voir « Registered tunnel connection ». Dans le tableau de bord, le tunnel passe à **Healthy**.
4. Ouvrez `https://tactx.dev` depuis le **téléphone en 4G/5G** (pas en Wi-Fi maison) : le site doit s'afficher avec le cadenas.

Pour arrêter le tunnel seul : `docker compose stop cloudflared`.

## Étape 5 — Brancher l'application Android
Compilez l'application en mode connecté (elle ouvre votre serveur au lieu du serveur embarqué) :

```powershell
# Windows PowerShell, dans android-app (avec le JDK 21 actif)
$env:TACTX_URL = "https://tactx.dev"
.\build-apk.bat
```
```bash
# Linux / macOS
TACTX_URL=https://tactx.dev ./build-apk.sh
```
Désinstallez l'ancienne application, installez la nouvelle APK : les inscriptions, connexions et la base arrivent maintenant **sur votre PC**. Vous vous connectez à `/admin/` avec `ADMIN_EMAIL` et `ADMIN_PASSWORD`.

---

## Sécurité : à faire avant d'ouvrir à d'autres personnes
- **Mot de passe admin fort** dans `.env` (`ADMIN_PASSWORD=`), jamais laissé vide en public.
- **Cloudflare Access (facultatif, gratuit jusqu'à 50 personnes)** : Zero Trust → **Access → Applications → Add → Self-hosted**, domaine `tactx.dev`, chemin `admin` (et `api/admin`) → règle « Allow » seulement pour votre e-mail. Le portail d'administration demande alors un code envoyé par e-mail avant même d'atteindre le serveur. Ne protégez pas tout le site de cette façon : l'application mobile ne saurait pas passer l'écran de connexion Cloudflare.
- **Inscriptions** : aujourd'hui n'importe qui connaissant l'adresse peut créer un compte. Ne diffusez pas l'adresse largement tant que la validation manuelle des comptes n'est pas ajoutée.
- **Sauvegardes** : la base est dans le volume Docker `tactx-data` (copie automatique quotidienne dans `/data/backups`). Copiez régulièrement ce dossier ailleurs (disque externe, autre machine) : le PC peut tomber en panne.
- **Mises à jour** : `docker compose pull cloudflared && docker compose --profile tunnel up -d` de temps en temps.

## Démarrage automatique
Les conteneurs ont `restart: unless-stopped` : ils redémarrent avec Docker. Sous Windows, activez dans Docker Desktop **Settings → General → Start Docker Desktop when you sign in**, et vérifiez que le PC ne se met pas en veille (Paramètres → Système → Alimentation → Veille : jamais).

## Dépannage
| Symptôme | Cause probable / solution |
|---|---|
| Erreur **502 Bad Gateway** de Cloudflare | Le tunnel marche mais pas le site : `docker compose ps` doit montrer `tactx-web` et `tactx-api` « healthy ». Vérifiez dans Public Hostname : Service URL `http://web:80` (pas `localhost`) |
| Erreur **1033** | Le tunnel n'est pas connecté : `docker compose logs cloudflared`, jeton incorrect ou conteneur arrêté |
| Le tunnel reste « Inactive/Down » | Jeton mal copié (espaces, guillemets), ou pas d'accès internet sortant depuis Docker |
| `DNS_PROBE_FINISHED_NXDOMAIN` | Domaine pas encore « Active » chez Cloudflare, ou sous-domaine mal saisi |
| Fonctionne en Wi-Fi mais pas en 4G | Vous testiez l'adresse locale (`localhost`, `192.168…`). Testez bien `https://tactx.dev` en 4G |
| Le GPS de la carte ne marche pas | L'adresse doit être en **https** (ce qui est le cas avec le tunnel) |
| Les e-mails n'arrivent pas | Renseignez `SMTP_*` et `PUBLIC_URL` dans `.env`, puis `docker compose up -d` |

## Test rapide sans domaine (temporaire)
Pour juger le principe en 1 minute, sans compte ni domaine :
```bash
docker run --rm --network tactx-map_default cloudflare/cloudflared:2025.11.1 tunnel --no-autoupdate --url http://web:80
```
(`tactx-map_default` = nom du réseau Docker du projet ; `docker network ls` vous le donne.) La commande affiche une adresse `https://xxxx.trycloudflare.com` valable tant qu'elle tourne. Pour l'APK, il faut le tunnel nommé avec votre domaine (étapes 1 à 4).

## Alternative privée : Tailscale
Si seuls vous et quelques proches utilisez l'application, Tailscale (gratuit) évite le domaine : installez-le sur le PC et sur chaque téléphone, puis utilisez l'adresse `http://nom-du-pc.tailnet.ts.net` ou activez *Tailscale Serve* pour obtenir du HTTPS. Rien n'est exposé sur internet, mais chaque appareil doit avoir Tailscale.
