import { Link } from "react-router-dom";
import { ArchitectureDiagram, ChannelDiagram, EnvelopeDiagram, Flow, SequenceDiagram, VerdictTree } from "../diagrams";
import { Callout, CodeBlock, Figure, H2, H3, InfoCard } from "../ui";

export function Architecture() {
  return (
    <>
      <p>
        La plateforme est une application web classique : une interface React dans le navigateur, et un serveur Python qui
        détient les salles et exécute MAYO. Les deux communiquent par une API HTTP et par des WebSockets pour le temps réel.
      </p>
      <Figure caption="Le navigateur parle au serveur par /api et /ws ; le serveur appelle le moteur MAYO." wide={680}>
        <ArchitectureDiagram />
      </Figure>

      <H2 id="modules">Les modules du backend</H2>
      <table>
        <thead><tr><th>Dossier</th><th>Rôle</th></tr></thead>
        <tbody>
          <tr><td><code>core/</code></td><td>Arithmétique du corps fini F₁₆, matrices, formes quadratiques, algèbre linéaire (élimination de Gauss).</td></tr>
          <tr><td><code>crypto/</code></td><td>SHAKE256, générateur AES-128-CTR, encodage des éléments de 4 bits en octets.</td></tr>
          <tr><td><code>keys/</code></td><td>Paramètres de MAYO1, génération des clés, développement des clés compactes en clés étendues.</td></tr>
          <tr><td><code>scheme/</code></td><td>Signature, vérification, matrices émulsifiantes, et traces pas à pas pour le laboratoire.</td></tr>
          <tr><td><code>realtime/</code></td><td>Salles, participants, format des messages signés, interception, verdicts, WebSockets.</td></tr>
          <tr><td><code>server.py</code></td><td>Point d'entrée FastAPI : monte l'API, les WebSockets et sert le frontend compilé.</td></tr>
        </tbody>
      </table>
      <Callout type="note" title="Fait à la main">
        Toute l'arithmétique de MAYO est écrite dans le projet. Seuls AES (via <code>pycryptodome</code>) et SHAKE256 (module
        standard <code>hashlib</code>) viennent de bibliothèques.
      </Callout>

      <H2 id="frontend">Le frontend</H2>
      <p>
        React, TypeScript, Vite et Tailwind. Chaque page correspond à une route : <code>/</code> (accueil),{" "}
        <code>/room/:code</code> (salle), <code>/oscar</code> (console de l'attaquant), <code>/lab</code> (laboratoire) et{" "}
        <code>/docs</code>. Le jeton de chaque participant est gardé dans le navigateur, ce qui permet de revenir dans une
        salle après un rechargement.
      </p>

      <H2 id="memoire">Pourquoi un seul worker</H2>
      <p>
        Il n'y a pas de base de données : salles, clés et messages vivent dans la mémoire du processus. Plusieurs workers ne
        partageraient pas cette mémoire, et Bob pourrait ne pas trouver la salle d'Alice. Le serveur tourne donc toujours
        avec <code>--workers 1</code>. Les calculs MAYO, qui prennent du temps processeur, sont exécutés dans un fil à part
        pour ne pas bloquer les autres connexions.
      </p>
    </>
  );
}

export function Rooms() {
  return (
    <>
      <p>
        Tout se passe dans une <strong>salle</strong> : un espace temporaire à deux participants, identifié par un code
        court. Chaque participant reçoit un jeton secret qui l'authentifie pour la suite.
      </p>
      <Figure caption="Les trois rôles de la simulation." wide={600}><ChannelDiagram /></Figure>

      <H2 id="roles">Les rôles</H2>
      <div className="not-prose grid gap-3 sm:grid-cols-3">
        <InfoCard title="Alice">Crée la salle, génère ses clés, envoie des textes et des fichiers signés.</InfoCard>
        <InfoCard title="Bob">Rejoint avec le code, génère ses clés, vérifie ce qu'il reçoit et peut répondre à Alice.</InfoCard>
        <InfoCard title="Oscar">Ne fait pas partie de la salle : il observe tout le trafic depuis sa console et peut le manipuler.</InfoCard>
      </div>

      <H2 id="cycle">Cycle de vie d'une salle</H2>
      <Flow items={[
        { title: "Création", detail: "POST /api/rooms → code + jeton d'Alice" },
        { title: "Arrivée de Bob", detail: "POST /api/rooms/{code}/join" },
        { title: "Clés", detail: "chacun : POST …/keys → empreinte" },
        { title: "Échanges", detail: "messages, vérifications", tone: "accent" },
      ]} />

      <H3 id="code">Le code de salle</H3>
      <p>
        Il est formé de 6 caractères tirés au hasard, sous la forme <code>K7M-4QX</code>. L'alphabet exclut les caractères
        faciles à confondre (<code>O</code> et <code>0</code>, <code>I</code>, <code>1</code> et <code>L</code>) pour qu'on
        puisse le dicter sans erreur.
      </p>

      <H3 id="duree">Durée de vie</H3>
      <p>
        Une salle inactive est supprimée au bout de <strong>30 minutes</strong> (<code>ROOM_TTL_SECONDS</code>), et le serveur
        accepte au plus <strong>100 salles</strong> à la fois (<code>MAX_ROOMS</code>).
      </p>

      <H2 id="cles">Les clés de chaque participant</H2>
      <p>
        En cliquant sur <em>Générer mes clés</em>, le serveur exécute la génération MAYO1 (environ une seconde) et renvoie
        la clé publique et son <strong>empreinte</strong> : les 16 premiers caractères hexadécimaux de son SHA-256, groupés
        par quatre. C'est cette empreinte qu'Alice doit transmettre à Bob par un autre moyen.
      </p>
      <Callout type="warn" title="Simplification">
        Dans une vraie application, la clé secrète ne quitterait jamais l'appareil d'Alice. Ici, le serveur la garde pour
        signer à sa place : c'est plus simple pour une démonstration, mais ce n'est pas un modèle de sécurité réel.
      </Callout>
    </>
  );
}

export function Messages() {
  return (
    <>
      <p>
        Un message de la plateforme ne se résume pas à son texte. Pour qu'Oscar ne puisse ni le détourner ni le réutiliser,
        la signature couvre un ensemble d'octets précis : le <strong>format MAYO-MSG-1</strong>, défini dans{" "}
        <code>realtime/signing.py</code>.
      </p>
      <Figure caption="Les octets signés et ce qui accompagne le message." wide={680}><EnvelopeDiagram /></Figure>

      <H2 id="champs">Les champs signés</H2>
      <table>
        <thead><tr><th>Champ</th><th>Rôle</th><th>Ce qu'il empêche</th></tr></thead>
        <tbody>
          <tr><td><code>MAYO-MSG-1</code></td><td>étiquette de format</td><td className="text-muted">réutiliser une signature faite pour un autre usage</td></tr>
          <tr><td><code>msg_id</code></td><td>identifiant aléatoire du message</td><td className="text-muted">le rejeu passe inaperçu</td></tr>
          <tr><td><code>ts</code></td><td>date d'envoi</td><td className="text-muted">antidater ou postdater</td></tr>
          <tr><td><code>kind</code>, <code>name</code></td><td>texte ou fichier, nom du fichier</td><td className="text-muted">renommer une pièce jointe</td></tr>
          <tr><td><code>sender</code></td><td>expéditeur</td><td className="text-muted">attribuer le message à quelqu'un d'autre</td></tr>
          <tr><td><code>recipient</code></td><td>destinataire</td><td className="text-muted">rediriger le message vers une autre personne</td></tr>
          <tr><td>contenu</td><td>le texte (≤ 2000 caractères) ou le fichier (≤ 3 Mo)</td><td className="text-muted">modifier le contenu</td></tr>
        </tbody>
      </table>

      <H2 id="encodage">Encodage</H2>
      <p>
        L'en-tête est un tableau JSON compact, précédé de sa longueur sur 4 octets, puis vient le contenu brut. Ce format est
        <strong> canonique</strong> : l'expéditeur et le destinataire reconstruisent exactement les mêmes octets, condition
        indispensable pour que la vérification fonctionne.
      </p>
      <CodeBlock title="realtime/signing.py" lang="python" code={`head = json.dumps(
    ["MAYO-MSG-1", msg_id, ts, kind, name, sender, recipient],
    separators=(",", ":"), ensure_ascii=False,
).encode("utf-8")
signed = struct.pack(">I", len(head)) + head + content`} />
      <Callout type="tip">
        Préfixer la longueur de l'en-tête évite toute ambiguïté : impossible de déplacer des octets de l'en-tête vers le
        contenu (ou l'inverse) en gardant la même suite d'octets.
      </Callout>
    </>
  );
}

export function Verdicts() {
  const rows: [string, string, string, string][] = [
    ["authentic", "Authentique", "contenu intact, clé conforme à l'empreinte de confiance", "ok"],
    ["invalid", "Invalide", "contenu ou signature modifié", "ko"],
    ["unknown_key", "Clé inconnue", "signature valide, mais faite avec une autre clé que celle attendue", "ko"],
    ["unsigned", "Non signé", "aucune signature", "neutral"],
    ["replay", "Rejeu", "signature valide, mais message déjà reçu", "warn"],
    ["unconfirmed", "Non confirmé", "signature valide, mais aucune empreinte de confiance fournie", "neutral"],
  ];
  const tone: Record<string, string> = {
    ok: "border-moss/40 text-moss", ko: "border-brick/40 text-brick", warn: "border-warn/40 text-warn", neutral: "border-mist text-muted",
  };
  return (
    <>
      <p>
        Quand Bob vérifie un message, il fournit l'empreinte qu'Alice lui a communiquée. Le serveur exécute la vérification
        MAYO, puis enchaîne une série de tests. Le premier qui échoue détermine le verdict.
      </p>
      <Figure caption="L'ordre exact des tests, tel qu'il est codé dans realtime/service.py." wide={600}><VerdictTree /></Figure>

      <H2 id="liste">Les six verdicts</H2>
      <table>
        <thead><tr><th>Code</th><th>Verdict</th><th>Signification</th></tr></thead>
        <tbody>
          {rows.map(([c, l, d, t]) => (
            <tr key={c}>
              <td><span className={`inline-block rounded-sm border px-1.5 py-px font-mono text-xs ${tone[t]}`}>{c}</span></td>
              <td className="whitespace-nowrap">{l}</td>
              <td className="text-muted">{d}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <H2 id="pourquoi-ordre">Pourquoi cet ordre</H2>
      <ul>
        <li><strong>D'abord les mathématiques</strong> : si l'équation MAYO n'est pas vérifiée, inutile d'aller plus loin, le message a été altéré.</li>
        <li><strong>Ensuite le rejeu</strong> : une vieille signature authentique reste valide, seul l'identifiant déjà vu la trahit.</li>
        <li><strong>Enfin l'identité</strong> : une signature valide ne dit rien de <em>qui</em> a signé tant qu'on ne compare pas la clé à une empreinte de confiance.</li>
      </ul>

      <H2 id="animation">Le workflow animé</H2>
      <p>
        Dans la salle, chaque vérification peut être rejouée sous forme d'animation : découpage de la signature, calcul du
        condensé, dérivation de la cible, évaluation du système public, comparaison. L'étape qui échoue est mise en évidence,
        ce qui permet de voir <em>où</em> l'attaque d'Oscar a été détectée.
      </p>
    </>
  );
}

export function Oscar() {
  const mods: [string, string, string][] = [
    ["flip_content_bit", "inverse un bit du contenu", "invalid"],
    ["replace_text / replace_file", "remplace le texte ou le fichier", "invalid"],
    ["flip_signature_bit", "inverse un bit de la signature", "invalid"],
    ["swap_public_key", "remplace la clé publique jointe par celle d'Oscar", "invalid"],
    ["resign_with_admin_key", "modifie puis re-signe avec la clé d'Oscar", "unknown_key"],
  ];
  const injects: [string, string, string][] = [
    ["unsigned", "message sans signature", "unsigned"],
    ["admin_key", "message signé avec la clé d'Oscar, au nom d'Alice", "unknown_key"],
    ["forged_sig", "nouveau contenu avec une ancienne signature d'Alice", "invalid"],
    ["replay", "renvoie à l'identique un message déjà livré", "replay"],
  ];
  return (
    <>
      <p>
        Oscar est l'<strong>attaquant au milieu</strong> (man-in-the-middle) : il voit passer chaque message et peut agir
        dessus. Sa console est sur <code>/oscar</code>, protégée par le mot de passe <code>ADMIN_PASSWORD</code>.
      </p>
      <Figure caption="Avec l'interception active, chaque message est retenu jusqu'à ce qu'Oscar décide." wide={680}>
        <SequenceDiagram />
      </Figure>

      <H2 id="intercepter">Intercepter</H2>
      <p>
        Par défaut, Oscar observe sans bloquer. S'il active l'<strong>interception</strong> d'une salle, chaque nouveau
        message reste « en transit » chez lui. Il peut alors le <strong>libérer</strong> tel quel, le{" "}
        <strong>modifier</strong> avant de le libérer, ou le <strong>bloquer</strong> : Bob ne le recevra jamais.
      </p>

      <H2 id="modifier">Modifier un message retenu</H2>
      <table>
        <thead><tr><th>Opération</th><th>Effet</th><th>Verdict chez Bob</th></tr></thead>
        <tbody>
          {mods.map(([o, e, v]) => (
            <tr key={o}><td><code>{o}</code></td><td>{e}</td><td><code>{v}</code></td></tr>
          ))}
        </tbody>
      </table>

      <H2 id="injecter">Injecter un faux message</H2>
      <p>Oscar peut aussi fabriquer un message de toutes pièces et choisir l'expéditeur affiché.</p>
      <table>
        <thead><tr><th>Mode</th><th>Ce qu'Oscar envoie</th><th>Verdict chez Bob</th></tr></thead>
        <tbody>
          {injects.map(([o, e, v]) => (
            <tr key={o}><td><code>{o}</code></td><td>{e}</td><td><code>{v}</code></td></tr>
          ))}
        </tbody>
      </table>

      <Callout type="tip" title="La leçon">
        Toutes les attaques sont détectées, mais pas par le même mécanisme : les mathématiques de MAYO repèrent toute
        modification (<code>invalid</code>), l'identifiant repère le rejeu (<code>replay</code>), et seule l'empreinte de
        confiance démasque une signature valide faite avec la mauvaise clé (<code>unknown_key</code>). Si Bob oublie de
        fournir l'empreinte, il obtient <code>unconfirmed</code> : la signature seule ne prouve pas l'identité.
      </Callout>
      <p>
        Chaque message garde un <strong>historique</strong> visible dans la console (retenu, modifié, libéré…), ce qui permet
        de retracer ce qu'Oscar a fait avant que Bob ne le reçoive. Le serveur conserve en plus la version d'origine envoyée
        par Alice : les modifications d'Oscar ne l'écrasent jamais.
      </p>
    </>
  );
}

export function LabPage() {
  return (
    <>
      <p>
        Le <Link to="/lab">laboratoire</Link> exécute MAYO1 hors de toute salle, pour observer l'algorithme lui-même. Il
        s'utilise en trois temps, dans l'ordre.
      </p>
      <Flow items={[
        { title: "Générer", detail: "POST /api/keygen" },
        { title: "Signer", detail: "POST /api/sign · message" },
        { title: "Vérifier", detail: "POST /api/verify · option : altérer", tone: "accent" },
      ]} />

      <H2 id="affichage">Ce qui est affiché</H2>
      <ul>
        <li><strong>Les tailles</strong> réelles des clés compactes, des clés étendues et de la signature.</li>
        <li><strong>Les durées</strong> de chaque opération, mesurées sur le serveur.</li>
        <li><strong>La trace</strong> : la liste ordonnée des étapes internes (graines dérivées, matrices développées, système linéaire, solution trouvée…), avec leurs dimensions.</li>
      </ul>
      <Callout type="note" title="Aucun secret affiché">
        La trace ne contient jamais les valeurs secrètes (<code>seed_sk</code>, <code>O</code>) : seulement leurs tailles,
        leurs dimensions et les valeurs publiques.
      </Callout>

      <H2 id="alterer">Altérer avant de vérifier</H2>
      <p>
        L'option d'altération modifie le message juste avant la vérification. On voit alors la cible <code>t</code> changer
        complètement et la comparaison finale échouer : c'est l'effet avalanche du hachage, appliqué à la signature.
      </p>
    </>
  );
}

export function ApiPage() {
  return (
    <>
      <p>
        Tout ce que fait l'interface passe par une API HTTP documentée. La documentation interactive (Swagger) est disponible
        sur <code>/api/docs</code> quand le serveur tourne.
      </p>

      <H2 id="participants">Participants</H2>
      <p>Les routes de salle attendent l'en-tête <code>Authorization: Bearer &lt;jeton&gt;</code>, sauf la création et l'arrivée.</p>
      <table>
        <thead><tr><th>Route</th><th>Corps</th><th>Effet</th></tr></thead>
        <tbody>
          <tr><td><code>POST /api/rooms</code></td><td><code>name</code></td><td>crée une salle ; renvoie code, jeton et rôle d'Alice</td></tr>
          <tr><td><code>POST /api/rooms/{"{code}"}/join</code></td><td><code>name</code></td><td>rejoint en tant que Bob</td></tr>
          <tr><td><code>GET /api/rooms/{"{code}"}/state</code></td><td>—</td><td>état complet de la salle vu par ce participant</td></tr>
          <tr><td><code>POST /api/rooms/{"{code}"}/keys</code></td><td>—</td><td>génère la paire MAYO1 ; renvoie l'empreinte</td></tr>
          <tr><td><code>POST /api/rooms/{"{code}"}/messages</code></td><td><code>kind</code>, <code>text</code> ou <code>file_b64</code></td><td>signe et envoie</td></tr>
          <tr><td><code>POST …/messages/{"{seq}"}/verify</code></td><td><code>trusted_fingerprint</code></td><td>vérifie ; renvoie le verdict et la trace</td></tr>
        </tbody>
      </table>
      <CodeBlock title="exemple" code={`curl -X POST http://127.0.0.1:8000/api/rooms \\
  -H "Content-Type: application/json" -d '{"name":"Alice"}'

# {"code":"K7M-4QX","token":"…","role":"alice","name":"Alice"}`} />

      <H2 id="oscar">Oscar</H2>
      <p>On obtient un jeton avec <code>POST /api/admin/login</code> (corps : <code>password</code>).</p>
      <table>
        <thead><tr><th>Route</th><th>Effet</th></tr></thead>
        <tbody>
          <tr><td><code>GET /api/admin/rooms</code></td><td>liste des salles</td></tr>
          <tr><td><code>GET /api/admin/rooms/{"{code}"}</code></td><td>détail d'une salle et de tout son trafic</td></tr>
          <tr><td><code>POST …/intercept</code></td><td>active ou coupe l'interception (<code>enabled</code>)</td></tr>
          <tr><td><code>POST …/messages/{"{seq}"}/modify</code></td><td>modifie un message retenu (<code>op</code>)</td></tr>
          <tr><td><code>POST …/messages/{"{seq}"}/release</code></td><td>libère un message retenu</td></tr>
          <tr><td><code>POST …/messages/{"{seq}"}/drop</code></td><td>bloque un message retenu</td></tr>
          <tr><td><code>POST …/inject</code></td><td>injecte un message (<code>to</code>, <code>claim_from</code>, <code>mode</code>)</td></tr>
        </tbody>
      </table>

      <H2 id="websocket">Événements WebSocket</H2>
      <p>Les WebSockets poussent les changements en temps réel ; le jeton est passé en paramètre <code>?token=</code>.</p>
      <div className="not-prose grid gap-3 sm:grid-cols-2">
        <InfoCard title="/ws/rooms/{code}">
          <span className="font-mono text-xs leading-6">hello · presence · peer_joined · keys_ready · signing · message_status · message_received · message_verified</span>
        </InfoCard>
        <InfoCard title="/ws/admin">
          <span className="font-mono text-xs leading-6">hello · room_updated · room_closed · transit · message_updated</span>
        </InfoCard>
      </div>
    </>
  );
}

export function Deploy() {
  return (
    <>
      <p>
        En production, le frontend est compilé en fichiers statiques puis servi par le même serveur FastAPI que l'API : un
        seul service, une seule adresse, aucun problème de CORS.
      </p>
      <Flow items={[
        { title: "git push", detail: "branche suivie" },
        { title: "render.yaml", detail: "service Docker, 1 instance" },
        { title: "Étape Node", detail: "npm ci · npm run build" },
        { title: "Étape Python", detail: "pip install · copie de dist/" },
        { title: "uvicorn", detail: "/ · /api · /ws sur $PORT", tone: "accent" },
      ]} />

      <H2 id="docker">L'image Docker</H2>
      <p>
        Le <code>Dockerfile</code> se fait en deux étapes. La première, avec Node, compile React. La seconde, avec Python,
        installe le backend et récupère uniquement le dossier <code>dist/</code> : Node n'est pas dans l'image finale.
      </p>
      <CodeBlock title="Dockerfile" lang="dockerfile" code={`FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .
RUN npm run build

FROM python:3.12-slim
WORKDIR /app/backend
COPY backend/requirements-api.txt .
RUN pip install --no-cache-dir -r requirements-api.txt
COPY backend/ .
COPY --from=web /web/dist /app/frontend/dist
CMD ["sh", "-c", "uvicorn server:app --host 0.0.0.0 --port \${PORT:-8000} --workers 1"]`} />

      <H2 id="render">Sur Render</H2>
      <p>
        Sur render.com, choisis <strong>New → Blueprint</strong> puis ce dépôt. Render lit <code>render.yaml</code>, crée le
        service et génère un <code>ADMIN_PASSWORD</code> aléatoire, visible dans l'onglet <em>Environment</em>. Chaque{" "}
        <code>git push</code> redéploie automatiquement, après le contrôle de santé sur <code>/health</code>.
      </p>
      <Callout type="warn" title="Offre gratuite">
        Le service s'endort après une quinzaine de minutes sans visite (réveil en 30 à 60 secondes) et les salles, gardées en
        mémoire, disparaissent à chaque redémarrage.
      </Callout>

      <H2 id="variables">Variables d'environnement</H2>
      <table>
        <thead><tr><th>Variable</th><th>Défaut</th><th>Rôle</th></tr></thead>
        <tbody>
          <tr><td><code>ADMIN_PASSWORD</code></td><td className="text-muted">temporaire</td><td>mot de passe de la console d'Oscar</td></tr>
          <tr><td><code>ROOM_TTL_SECONDS</code></td><td className="font-mono">1800</td><td>durée de vie d'une salle inactive</td></tr>
          <tr><td><code>MAX_ROOMS</code></td><td className="font-mono">100</td><td>nombre maximal de salles simultanées</td></tr>
          <tr><td><code>CORS_ORIGINS</code></td><td className="font-mono">http://localhost:5173</td><td>origines autorisées en développement</td></tr>
          <tr><td><code>PORT</code></td><td className="font-mono">8000</td><td>port d'écoute, fourni par l'hébergeur</td></tr>
        </tbody>
      </table>
    </>
  );
}

export function Limits() {
  return (
    <>
      <p>
        La plateforme est faite pour apprendre et pour démontrer. Plusieurs choix la rendent inadaptée à un usage réel, et
        il vaut mieux les connaître, en particulier pour répondre aux questions lors d'une présentation.
      </p>
      <div className="not-prose grid gap-3 sm:grid-cols-2">
        <InfoCard title="Implémentation non validée">Pas de comparaison avec les vecteurs de test officiels (KAT) : rien ne garantit l'interopérabilité avec la référence.</InfoCard>
        <InfoCard title="Pas de temps constant">La durée des calculs peut dépendre des secrets, ce qui ouvre la porte aux attaques par canaux auxiliaires.</InfoCard>
        <InfoCard title="Le serveur signe à la place des participants">Les clés secrètes sont générées et gardées côté serveur, ce qu'aucun système réel ne ferait.</InfoCard>
        <InfoCard title="Pas de confidentialité">Les messages sont signés, pas chiffrés : Oscar, et le serveur, lisent tout.</InfoCard>
        <InfoCard title="Mémoire volatile">Pas de base de données : un redémarrage efface les salles, et le serveur ne tourne qu'avec un seul worker.</InfoCard>
        <InfoCard title="Empreinte manuelle">La confiance dans une clé dépend d'une comparaison humaine, là où le monde réel utilise des certificats.</InfoCard>
      </div>
      <H2 id="pistes">Pistes d'amélioration</H2>
      <ul>
        <li>Valider le moteur avec les KAT de l'équipe MAYO, puis viser les autres niveaux (MAYO2, MAYO3, MAYO5).</li>
        <li>Générer et garder les clés dans le navigateur, par exemple en compilant le moteur en WebAssembly.</li>
        <li>Ajouter un chiffrement post-quantique (ML-KEM) pour la confidentialité des échanges.</li>
        <li>Stocker les salles dans Redis ou une base de données pour permettre plusieurs instances.</li>
      </ul>
    </>
  );
}
