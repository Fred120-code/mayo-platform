import { Link } from "react-router-dom";
import { ChannelDiagram } from "../diagrams";
import { Callout, Cards, CodeBlock, Figure, H2, Icon, InfoCard, LinkCard, Step, Steps } from "../ui";

export function Overview() {
  return (
    <>
      <p>
        <strong>MAYO Platform</strong> est une plateforme pédagogique pour comprendre et manipuler <strong>MAYO</strong>,
        une signature numérique conçue pour résister aux ordinateurs quantiques. Elle réunit trois choses : une
        implémentation de MAYO1 écrite à la main en Python, un laboratoire qui détaille chaque calcul, et une simulation où
        Alice et Bob échangent des messages signés pendant qu'un attaquant, Oscar, tente de les tromper.
      </p>

      <Figure caption="Le scénario de la plateforme : Alice signe, Bob vérifie, Oscar attaque le canal." wide={600}>
        <ChannelDiagram />
      </Figure>

      <div className="not-prose grid grid-cols-2 gap-3 sm:grid-cols-4">
        <InfoCard title="Signature" value="321 o" />
        <InfoCard title="Clé publique" value="1168 o" />
        <InfoCard title="Clé secrète" value="24 o" />
        <InfoCard title="Corps fini" value="F₁₆" />
      </div>

      <H2 id="explorer">Explorer la documentation</H2>
      <Cards>
        <LinkCard to="/docs/post-quantique" title="Pourquoi le post-quantique" icon={<Icon name="alert" />}>
          La menace de l'ordinateur quantique sur RSA et ECDSA, et la réponse de la cryptographie.
        </LinkCard>
        <LinkCard to="/docs/huile-vinaigre" title="Huile et vinaigre" icon={<Icon name="key" />}>
          L'idée centrale : un système d'équations difficile, avec une trappe secrète.
        </LinkCard>
        <LinkCard to="/docs/algorithmes" title="Les trois algorithmes" icon={<Icon name="grid" />}>
          Génération des clés, signature et vérification, étape par étape.
        </LinkCard>
        <LinkCard to="/docs/salles" title="Alice, Bob et Oscar" icon={<Icon name="users" />}>
          Comment fonctionne une salle et qui peut faire quoi.
        </LinkCard>
        <LinkCard to="/docs/oscar" title="Les attaques d'Oscar" icon={<Icon name="shield" />}>
          Modifier, injecter, rejouer : et comment chaque attaque est détectée.
        </LinkCard>
        <LinkCard to="/docs/demarrage" title="Démarrage rapide" icon={<Icon name="bolt" />}>
          Lancer le projet et faire une première démonstration en cinq minutes.
        </LinkCard>
      </Cards>

      <H2 id="pour-qui">Pour qui ?</H2>
      <ul>
        <li><strong>Pour un exposé ou un cours</strong> : les schémas et la démonstration en direct rendent visible ce qu'apporte une signature.</li>
        <li><strong>Pour comprendre MAYO</strong> : le <Link to="/docs/laboratoire">laboratoire</Link> montre les tailles, les durées et les étapes internes de chaque algorithme.</li>
        <li><strong>Pour les curieux du code</strong> : le moteur est découpé en petits modules lisibles, du corps fini jusqu'au schéma complet.</li>
      </ul>

      <Callout type="warn" title="Projet éducatif">
        L'implémentation n'est pas validée par les vecteurs de test officiels. Elle sert à apprendre, pas à protéger de
        vraies données.
      </Callout>
    </>
  );
}

export function QuickStart() {
  return (
    <>
      <p>
        Le projet se compose d'un backend Python (FastAPI) et d'un frontend React. En développement, on lance les deux ;
        en production, un seul service sert tout.
      </p>

      <H2 id="installer">Installer et lancer</H2>
      <Steps>
        <Step title="Lancer le backend">
          <CodeBlock title="terminal 1" code={`cd backend
pip install -r requirements-api.txt
ADMIN_PASSWORD="choisis-un-mot-de-passe" uvicorn server:app --reload`} />
          <p>Le mot de passe est celui de la console d'Oscar. Sans lui, un mot de passe temporaire est affiché au démarrage.</p>
        </Step>
        <Step title="Lancer le frontend">
          <CodeBlock title="terminal 2" code={`cd frontend
npm install
npm run dev        # http://localhost:5173`} />
          <p>Vite transmet automatiquement les appels <code>/api</code> et <code>/ws</code> au backend sur le port 8000.</p>
        </Step>
        <Step title="Ou tout en un avec Docker">
          <CodeBlock code={`docker build -t mayo-platform .
docker run -p 8000:8000 -e ADMIN_PASSWORD=... mayo-platform`} />
        </Step>
      </Steps>

      <H2 id="demo">Première démonstration</H2>
      <Steps>
        <Step title="Alice crée une salle">
          Sur l'accueil, saisis un nom et clique sur <em>Créer la salle</em>. Un code comme <code>K7M-4QX</code> s'affiche.
        </Step>
        <Step title="Bob rejoint la salle">
          Dans un autre onglet ou un autre navigateur, saisis le code et rejoins en tant que Bob.
        </Step>
        <Step title="Chacun génère ses clés">
          Une empreinte du type <code>A214-1057-8234-1920</code> apparaît. Alice la communique à Bob « par un autre canal ».
        </Step>
        <Step title="Alice envoie, Bob vérifie">
          Bob colle l'empreinte d'Alice et lance la vérification : verdict <code>authentic</code>.
        </Step>
        <Step title="Oscar entre en jeu">
          Ouvre <code>/oscar</code>, connecte-toi, active l'interception de la salle et modifie le prochain message. Côté
          Bob, la vérification donne <code>invalid</code>.
        </Step>
      </Steps>

      <Callout type="tip">
        Pour une démonstration devant un public, ouvre Alice, Bob et Oscar dans trois fenêtres côte à côte : chaque action
        apparaît en temps réel chez les autres.
      </Callout>
    </>
  );
}
