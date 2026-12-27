# MAYO Platform

Plateforme éducative autour de la signature post-quantique MAYO1.

```
backend/    FastAPI : moteur MAYO (Python), laboratoire de calcul, salles temps réel, console d'Oscar (attaquant)
frontend/   React + Vite + TypeScript + Tailwind : accueil, salle Alice/Bob, console d'Oscar, laboratoire
```

## Lancer le backend

```bash
cd backend
pip install -r requirements-api.txt
ADMIN_PASSWORD="choisis-un-mot-de-passe" uvicorn server:app --reload
```

- Sans `ADMIN_PASSWORD`, un mot de passe temporaire est affiché au démarrage.
- **Un seul worker** : les salles et les clés sont en mémoire.
- Laboratoire de calcul (inchangé) : http://127.0.0.1:8000
- Documentation interactive de l'API : http://127.0.0.1:8000/api/docs

Variables : `ADMIN_PASSWORD`, `CORS_ORIGINS` (défaut `http://localhost:5173`),
`ROOM_TTL_SECONDS` (1800), `MAX_ROOMS` (100).

## Lancer le frontend

**Développement** (deux terminaux) :

```bash
# terminal 1 : backend (voir ci-dessus)
# terminal 2 :
cd frontend && npm install && npm run dev      # http://localhost:5173
```
Vite transmet `/api` et `/ws` au backend (8000). Pour un autre backend : `VITE_BACKEND=http://hote:port npm run dev`.

**Production, un seul service** : `cd frontend && npm run build`, puis lance le backend : il sert `frontend/dist`
sur http://127.0.0.1:8000 (l'ancienne page de laboratoire reste sur `/legacy-lab`).

**Docker** (à la racine) : `docker build -t mayo-platform . && docker run -p 8000:8000 -e ADMIN_PASSWORD=... mayo-platform`

## Déployer sur Render

Le fichier [`render.yaml`](render.yaml) décrit le service (Docker, offre gratuite, une seule instance).

1. Sur render.com : **New → Blueprint**, puis choisir ce dépôt GitHub.
2. Render lit `render.yaml`, crée le service `mayo-platform` et génère un `ADMIN_PASSWORD` aléatoire
   (visible dans l'onglet **Environment** du service : c'est le mot de passe d'Oscar).
3. Chaque `git push` sur la branche suivie redéploie automatiquement.

Limites de l'offre gratuite : le service s'endort après ~15 min d'inactivité (réveil en 30 à 60 s)
et les salles, gardées en mémoire, sont perdues à chaque redémarrage.

## Pages

| Route | Rôle |
|---|---|
| `/` | créer ou rejoindre une salle avec un code |
| `/room/:code` | salle en temps réel : clés, empreinte de confiance, messages et fichiers signés, vérification et workflow animé |
| `/oscar` | console d'Oscar, l'attaquant au milieu du canal : salles, trafic, interception, modification, blocage, injection, rejeu |
| `/lab` | laboratoire de calcul : génération, signature et vérification pas à pas |
| `/docs` | documentation : le sujet (signature post-quantique, MAYO) et ce que permet la plateforme |

## Tests

```bash
cd backend && pytest tests/test_platform.py
```

## Scénario

1. Alice crée une salle (`POST /api/rooms`) et reçoit un code `K7M-4QX` et un jeton.
2. Bob rejoint avec le code (`POST /api/rooms/{code}/join`).
3. Chacun génère ses clés (`/keys`) et obtient une empreinte.
4. Alice envoie un texte ou un fichier signé (`/messages`). Bob le vérifie (`/messages/{seq}/verify`)
   en donnant l'empreinte d'Alice reçue par un autre canal. Bob peut répondre à Alice.
5. Oscar, l'attaquant (`/api/admin/login`), voit tout le trafic, active l'interception d'une salle, modifie,
   libère ou bloque un message, ou injecte ses propres messages.

## Verdicts de vérification

| Verdict | Signification |
|---|---|
| `authentic` | contenu intact, clé conforme à l'empreinte de confiance |
| `invalid` | contenu ou signature modifié |
| `unknown_key` | signature valide, mais clé différente de celle attendue (usurpation) |
| `unsigned` | aucune signature |
| `replay` | signature valide mais message déjà reçu (rejeu) |
| `unconfirmed` | signature valide, aucune empreinte de confiance fournie |

## Événements WebSocket

Participants (`/ws/rooms/{code}?token=…`) : `hello`, `presence`, `peer_joined`, `keys_ready`, `signing`,
`message_status`, `message_received`, `message_verified`.
Oscar (`/ws/admin?token=…`) : `hello`, `room_updated`, `room_closed`, `transit`, `message_updated`.

## Limites

Projet éducatif : l'implémentation MAYO n'est pas validée par les vecteurs officiels (KAT) et ne doit pas
protéger de vraies données. Dans cette démo, le serveur détient les clés secrètes des participants.
