import { Link } from "react-router-dom";
import {
  BlockMatrixDiagram, FingerprintFlow, Flow, KeygenDiagram, OilVinegarVector, SignVerifyDiagram, SizeComparison,
  ThreatComparison, TrapdoorDiagram, WhippingDiagram,
} from "../diagrams";
import { Callout, Figure, H2, H3, InfoCard, M, Step, Steps } from "../ui";

export function PostQuantum() {
  return (
    <>
      <p>
        Les signatures utilisées partout aujourd'hui (sites web, mises à jour logicielles, documents officiels) reposent
        presque toutes sur <strong>RSA</strong> ou sur les <strong>courbes elliptiques</strong> (ECDSA, Ed25519). Leur
        sécurité tient à deux problèmes réputés difficiles : factoriser un grand nombre, et calculer un logarithme discret.
      </p>

      <H2 id="menace">La menace quantique</H2>
      <p>
        En 1994, Peter Shor a montré qu'un ordinateur quantique suffisamment grand résoudrait ces deux problèmes
        <strong> en temps polynomial</strong>. Ce jour-là, n'importe qui pourrait retrouver une clé secrète à partir de la
        clé publique, et donc signer à la place de son propriétaire.
      </p>
      <ThreatComparison />
      <p>
        L'algorithme de Grover, l'autre grand algorithme quantique, n'accélère la recherche exhaustive que
        <strong> quadratiquement</strong> : il suffit d'augmenter la taille des paramètres pour le contrer. C'est Shor qui
        rend le changement d'algorithme indispensable.
      </p>

      <H2 id="pourquoi-maintenant">Pourquoi s'en occuper dès maintenant</H2>
      <ul>
        <li><strong>Les signatures durent</strong> : un certificat racine ou un micrologiciel signé aujourd'hui peut rester en service quinze ou vingt ans.</li>
        <li><strong>Migrer prend du temps</strong> : protocoles, cartes à puce, matériel embarqué… remplacer un algorithme partout se compte en années.</li>
        <li><strong>La date est inconnue</strong> : personne ne sait quand un ordinateur quantique assez puissant existera, il faut donc être prêt avant.</li>
      </ul>

      <H2 id="nist">La normalisation par le NIST</H2>
      <p>
        Le NIST, l'organisme de normalisation américain, organise depuis 2016 la sélection de nouveaux algorithmes. En 2024,
        il a publié ses premiers standards de signature : <strong>ML-DSA</strong> (issu de Dilithium) et
        <strong> SLH-DSA</strong> (issu de SPHINCS+), Falcon devant suivre. Pour ne pas dépendre d'une seule famille
        mathématique, il a lancé un appel à <strong>signatures supplémentaires</strong> : MAYO en fait partie et a été retenu
        pour le second tour en octobre 2024.
      </p>
      <Callout type="note" title="Pourquoi diversifier ?">
        ML-DSA et Falcon reposent tous deux sur les réseaux euclidiens. Si une attaque était découverte sur cette famille,
        des schémas fondés sur d'autres problèmes, comme les systèmes multivariés de MAYO, prendraient le relais.
      </Callout>
    </>
  );
}

export function Signatures() {
  return (
    <>
      <p>
        Une signature numérique est l'équivalent mathématique d'une signature manuscrite, en beaucoup plus solide : elle
        dépend du contenu exact du message, et personne ne peut l'imiter sans la clé secrète.
      </p>

      <H2 id="garanties">Ce qu'elle garantit</H2>
      <div className="not-prose grid gap-3 sm:grid-cols-3">
        <InfoCard title="Authenticité">Le message vient bien du détenteur de la clé secrète.</InfoCard>
        <InfoCard title="Intégrité">Le message n'a pas été modifié, pas même d'un octet.</InfoCard>
        <InfoCard title="Non-répudiation">L'expéditeur ne peut pas nier avoir signé.</InfoCard>
      </div>
      <p>
        Elle ne garantit pas la <strong>confidentialité</strong> : un message signé reste lisible par tous. Sur la plateforme,
        Oscar lit tout ; il ne peut simplement rien modifier sans être détecté.
      </p>

      <H2 id="deux-cles">Une paire de clés</H2>
      <p>
        Chaque participant possède une <strong>clé secrète</strong> <M>sk</M>, qu'il garde pour lui et qui sert à signer, et
        une <strong>clé publique</strong> <M>pk</M>, qu'il distribue et qui permet à n'importe qui de vérifier.
      </p>
      <Figure caption="Signer demande la clé secrète ; vérifier n'a besoin que de la clé publique." wide={620}>
        <SignVerifyDiagram />
      </Figure>

      <H2 id="empreinte">Le problème de la clé publique</H2>
      <p>
        Une signature valide prouve seulement que le message a été signé avec la clé secrète <em>correspondant à la clé
        publique utilisée</em>. Si Oscar remplace la clé d'Alice par la sienne, sa signature sera mathématiquement valide.
        Il faut donc s'assurer que la clé publique appartient bien à Alice.
      </p>
      <p>
        La plateforme résout ce problème avec une <strong>empreinte</strong> : un résumé court de la clé publique, que l'on
        compare par un autre canal (de vive voix, par téléphone…).
      </p>
      <FingerprintFlow />
      <Callout type="tip">
        Dans le monde réel, ce rôle est joué par les <strong>certificats</strong> et les autorités de certification, qui
        attestent qu'une clé publique appartient à une personne ou à un site.
      </Callout>
    </>
  );
}

export function MqProblem() {
  return (
    <>
      <p>
        MAYO appartient à la famille de la <strong>cryptographie multivariée</strong>. Sa sécurité repose sur un problème
        simple à énoncer : résoudre un système d'équations quadratiques à plusieurs inconnues.
      </p>

      <H2 id="systeme">Un système d'équations</H2>
      <p>
        On travaille dans un <strong>corps fini</strong> à 16 éléments, noté <M>F₁₆</M> : les nombres vont de 0 à 15, et
        toutes les opérations « bouclent » pour rester dans cet ensemble. Chaque élément tient sur 4 bits.
      </p>
      <div className="not-prose overflow-x-auto rounded-md border border-mist bg-paper px-5 py-4 font-mono text-[13.5px] leading-7">
        <p>p₁(x₁, …, x₆₆) = y₁</p>
        <p>p₂(x₁, …, x₆₆) = y₂</p>
        <p className="text-muted">⋮</p>
        <p>p₆₄(x₁, …, x₆₆) = y₆₄</p>
        <p className="mt-2 text-xs not-italic text-muted">chaque pᵢ est une somme de termes en xⱼ·xₖ : un polynôme de degré 2</p>
      </div>
      <p>
        Calculer <M>y = P(x)</M> à partir de <M>x</M> est immédiat. Le chemin inverse, trouver un <M>x</M> qui donne un
        <M> y</M> imposé, est le <strong>problème MQ</strong> (Multivariate Quadratic). Il est NP-difficile en général, et
        aucun algorithme, classique ou quantique, ne le résout efficacement pour ces tailles.
      </p>

      <H2 id="trappe">Une fonction à trappe</H2>
      <p>
        Pour signer, il faut pourtant résoudre ce système. L'astuce consiste à fabriquer un système qui <em>a l'air</em>{" "}
        aléatoire, mais qui cache une structure : la <strong>trappe</strong>. Celui qui la connaît résout le système
        facilement ; les autres font face au problème MQ.
      </p>
      <Figure caption="Évaluer P est public et rapide ; l'inverser n'est faisable qu'avec la trappe." wide={600}>
        <TrapdoorDiagram />
      </Figure>
      <Callout type="note" title="Le lien avec la signature">
        Signer un message revient à trouver une solution <M>s</M> de <M>P(s) = t</M>, où <M>t</M> est dérivé du message.
        Vérifier revient à recalculer <M>P(s)</M> et à le comparer à <M>t</M>. C'est la page{" "}
        <Link to="/docs/huile-vinaigre">huile et vinaigre</Link> qui explique la trappe.
      </Callout>
    </>
  );
}

export function OilVinegar() {
  return (
    <>
      <p>
        La trappe de MAYO vient d'une construction de 1997 due à Jacques Patarin : <strong>Oil and Vinegar</strong>{" "}
        (huile et vinaigre). Comme dans une vinaigrette, les deux types de variables ne se mélangent pas tout à fait.
      </p>

      <H2 id="deux-familles">Deux familles de variables</H2>
      <p>Les 66 variables sont séparées en deux groupes :</p>
      <Figure caption="Dans MAYO1 : 58 variables de vinaigre et 8 variables d'huile." wide={620}>
        <OilVinegarVector />
      </Figure>
      <p>
        La propriété clé : <strong>il n'y a jamais de terme huile × huile</strong> dans les équations. Si l'on fixe d'abord
        les variables de vinaigre au hasard, chaque équation devient <strong>linéaire</strong> en les variables d'huile. Et
        un système linéaire se résout très facilement, par élimination de Gauss.
      </p>

      <H2 id="cacher">Cacher la structure</H2>
      <p>
        Bien sûr, si la séparation était visible, tout le monde pourrait l'utiliser. On la cache par un changement de
        variables secret. Dans MAYO, ce secret est un sous-espace <M>O</M> de dimension 8, l'<strong>espace d'huile</strong>,
        sur lequel le système public s'annule :
      </p>
      <div className="not-prose rounded-md border border-mist bg-paper px-5 py-4 text-center font-mono text-[14px]">
        P(o) = 0 pour tout vecteur o de l'espace d'huile O
      </div>
      <p>Chaque équation publique est stockée sous forme de matrice, découpée en trois blocs :</p>
      <Figure caption="La structure en blocs d'une des 64 matrices publiques." wide={620}>
        <BlockMatrixDiagram />
      </Figure>

      <H2 id="signer-ov">Signer avec la trappe</H2>
      <Steps>
        <Step title="Choisir le vinaigre au hasard">On tire un vecteur de vinaigre <M>v</M>.</Step>
        <Step title="Le système devient linéaire">
          On cherche une signature de la forme <M>s = v + o</M>, avec <M>o</M> dans <M>O</M>. Comme <M>P</M> s'annule sur{" "}
          <M>O</M>, l'équation <M>P(v + o) = t</M> devient linéaire en <M>o</M>.
        </Step>
        <Step title="Résoudre">
          On résout ce système linéaire. S'il n'a pas de solution, on retire un autre vinaigre et on recommence.
        </Step>
      </Steps>

      <H3 id="limite-uov">La limite de l'Oil and Vinegar classique</H3>
      <p>
        Pour que le système linéaire ait une solution, il faut au moins autant d'inconnues d'huile que d'équations. Dans
        l'Oil and Vinegar classique (UOV), l'espace d'huile est donc grand, et les clés publiques pèsent des dizaines de
        kilo-octets. C'est ce que MAYO corrige.
      </p>
    </>
  );
}

export function Mayo() {
  return (
    <>
      <p>
        <strong>MAYO</strong>, proposé par Ward Beullens en 2021, reprend l'Oil and Vinegar avec un espace d'huile
        <strong> beaucoup trop petit</strong> pour signer directement : 8 inconnues d'huile pour 64 équations. Pour s'en
        sortir, il « fouette » plusieurs copies du système ensemble. D'où le nom : MAYO comme mayonnaise.
      </p>

      <H2 id="whipping">Le whipping</H2>
      <p>
        Au lieu d'un seul vecteur, une signature MAYO est formée de <M>k = 9</M> vecteurs <M>s₁, …, s₉</M>. Le système
        public est « gonflé » en un nouveau système <M>P*</M> qui combine les 9 vecteurs, ainsi que leurs interactions deux à
        deux.
      </p>
      <Figure caption="Les 9 blocs de la signature sont combinés en un seul résultat de 64 éléments." wide={660}>
        <WhippingDiagram />
      </Figure>
      <p>
        Chaque bloc apporte ses 8 inconnues d'huile : avec 9 blocs, on dispose de <strong>72 inconnues</strong>, plus que
        les <strong>64 équations</strong>. Le système linéaire a donc presque toujours une solution.
      </p>

      <H2 id="emulsifiant">Les matrices émulsifiantes</H2>
      <p>
        Pour combiner les blocs, MAYO utilise des matrices fixes <M>Eᵢⱼ</M>, dites <strong>émulsifiantes</strong> (dans le
        code, <code>scheme/emulsifier.py</code>). Elles mélangent les contributions de chaque paire de blocs de façon à
        ce qu'aucune combinaison ne se simplifie. Elles sont publiques et identiques pour tout le monde.
      </p>

      <H2 id="gain">Ce que l'on gagne</H2>
      <p>
        Comme l'espace d'huile est petit, le bloc <M>P₃</M> est minuscule et la clé publique compacte tient en
        <strong> 1168 octets</strong>, contre plusieurs dizaines de kilo-octets pour UOV. La signature reste courte :
        <strong> 321 octets</strong>.
      </p>
      <SizeComparison />
      <Callout type="tip">
        Résumé : MAYO = Oil and Vinegar avec une huile minuscule (clés compactes) + whipping (pour pouvoir signer quand
        même).
      </Callout>
    </>
  );
}

export function Parameters() {
  const rows: [string, string, string][] = [
    ["q", "16", "taille du corps fini F₁₆ ; un élément tient sur 4 bits"],
    ["n", "66", "nombre de variables d'un bloc"],
    ["m", "64", "nombre d'équations du système public"],
    ["o", "8", "dimension de l'espace d'huile"],
    ["v", "58", "variables de vinaigre (n − o)"],
    ["k", "9", "nombre de blocs fouettés ensemble ; on vérifie k·o = 72 ≥ m"],
    ["seed_sk", "24 o", "graine secrète : c'est la clé secrète compacte"],
    ["seed_pk", "16 o", "graine publique dont sont tirées P₁ et P₂"],
    ["sel", "24 o", "aléa ajouté à chaque signature"],
  ];
  return (
    <>
      <p>
        MAYO existe en plusieurs niveaux de sécurité. La plateforme implémente <strong>MAYO1</strong>, le plus léger,
        visant un niveau de sécurité comparable à AES-128. Les valeurs sont définies dans <code>backend/keys/parameters.py</code>.
      </p>

      <H2 id="table">Les paramètres</H2>
      <table>
        <thead><tr><th>Symbole</th><th>Valeur</th><th>Rôle</th></tr></thead>
        <tbody>
          {rows.map(([s, v, r]) => (
            <tr key={s}><td><code>{s}</code></td><td className="font-mono">{v}</td><td className="text-muted">{r}</td></tr>
          ))}
        </tbody>
      </table>

      <H2 id="tailles">D'où viennent les tailles</H2>
      <table>
        <thead><tr><th>Objet</th><th>Calcul</th><th>Taille</th></tr></thead>
        <tbody>
          <tr><td>Clé secrète compacte</td><td className="font-mono text-muted">seed_sk</td><td className="font-mono">24 o</td></tr>
          <tr><td>Clé publique compacte</td><td className="font-mono text-muted">seed_pk (16) + P₃ (64 × 36 éléments ÷ 2)</td><td className="font-mono">1168 o</td></tr>
          <tr><td>Signature</td><td className="font-mono text-muted">s (9 × 66 éléments ÷ 2 = 297) + sel (24)</td><td className="font-mono">321 o</td></tr>
        </tbody>
      </table>
      <p>
        <M>P₃</M> est triangulaire supérieure de taille 8 × 8 : 36 coefficients utiles par équation, soit
        64 × 36 = 2304 éléments de 4 bits, donc 1152 octets.
      </p>
      <Callout type="note" title="Clés compactes et clés étendues">
        Les clés compactes sont celles que l'on stocke ou transmet. Avant de signer ou de vérifier, on les « développe » en
        clés étendues (toutes les matrices recalculées), beaucoup plus grosses mais prêtes à l'emploi.
      </Callout>
    </>
  );
}

export function Algorithms() {
  return (
    <>
      <p>
        MAYO se résume à trois algorithmes. Chacun est implémenté dans <code>backend/keys/</code> et{" "}
        <code>backend/scheme/</code>, et le <Link to="/docs/laboratoire">laboratoire</Link> en affiche le déroulé réel.
      </p>

      <H2 id="keygen">1. Génération des clés</H2>
      <p>
        Tout part d'une graine aléatoire de 24 octets. Une fonction de hachage étendue (<strong>SHAKE256</strong>) en tire
        la graine publique et le secret <M>O</M> ; un générateur fondé sur <strong>AES-128-CTR</strong> développe ensuite
        la graine publique en matrices <M>P₁</M> et <M>P₂</M>.
      </p>
      <Figure caption="Toutes les clés sont dérivées d'une seule graine secrète de 24 octets." wide={680}>
        <KeygenDiagram />
      </Figure>

      <H2 id="sign">2. Signature</H2>
      <Steps>
        <Step title="Hacher le message">SHAKE256 calcule un condensé du message (32 octets).</Step>
        <Step title="Tirer un sel">Un sel de 24 octets est dérivé du condensé, d'un aléa neuf et de la clé secrète.</Step>
        <Step title="Calculer la cible t">
          <M>t = SHAKE256(condensé ‖ sel)</M>, un vecteur de 64 éléments de <M>F₁₆</M>.
        </Step>
        <Step title="Tirer le vinaigre et construire le système">
          On tire les 9 vecteurs de vinaigre, puis on assemble, avec les matrices <M>E</M>, un système linéaire de
          64 équations à 72 inconnues d'huile.
        </Step>
        <Step title="Résoudre, ou recommencer">
          Une élimination de Gauss donne une solution. Dans le rare cas où le système n'en a pas, on retire du vinaigre.
        </Step>
        <Step title="Assembler la signature">
          Chaque bloc vaut <M>sᵢ = (vᵢ + O·xᵢ, xᵢ)</M> : le vinaigre corrigé par l'huile, suivi de l'huile. Les 9 blocs sont encodés (297 octets) et suivis du sel : <strong>321 octets</strong>.
        </Step>
      </Steps>

      <H2 id="verify">3. Vérification</H2>
      <Flow items={[
        { title: "Découper", detail: "σ → s (297 o) + sel (24 o)" },
        { title: "Recalculer la cible", detail: "t = SHAKE256(H(m) ‖ sel)" },
        { title: "Évaluer", detail: "P*(s₁, …, s₉) avec les E" },
        { title: "Comparer", detail: "P*(s) = t ?", tone: "accent" },
      ]} />
      <p>
        La vérification n'utilise que la clé publique et ne contient aucune résolution : c'est une simple évaluation de
        polynômes, rapide et déterministe. Si un seul bit du message change, <M>t</M> change complètement et l'égalité
        échoue.
      </p>
      <Callout type="note" title="Pourquoi un sel ?">
        Le sel rend chaque signature différente, même pour un message identique. Il empêche aussi un attaquant de préparer
        des calculs à l'avance pour une cible <M>t</M> donnée.
      </Callout>
    </>
  );
}

export function Security() {
  return (
    <>
      <p>La sécurité de MAYO repose sur deux hypothèses, étudiées depuis plus de vingt-cinq ans pour l'Oil and Vinegar.</p>

      <H2 id="hypotheses">Ce qu'un attaquant devrait faire</H2>
      <div className="not-prose grid gap-3 sm:grid-cols-2">
        <InfoCard title="Attaque directe">
          Résoudre le système public <M>P*(s) = t</M> sans la trappe : c'est le problème MQ, difficile même pour un
          ordinateur quantique.
        </InfoCard>
        <InfoCard title="Attaque sur la clé">
          Retrouver l'espace d'huile <M>O</M> à partir de la clé publique. Les meilleures attaques connues restent hors de
          portée pour les paramètres choisis.
        </InfoCard>
      </div>

      <H2 id="pieges">Ce qui a été cassé, et ce que l'on en retient</H2>
      <p>
        Toutes les variantes multivariées n'ont pas survécu : <strong>Rainbow</strong>, finaliste du NIST, a été cassée en
        2022 par Ward Beullens, l'auteur même de MAYO. Rainbow ajoutait des couches de structure supplémentaires ; MAYO reste
        au contraire très proche de <strong>UOV</strong>, la version « déséquilibrée » de l'Oil and Vinegar (1999), qui
        résiste depuis plus de vingt-cinq ans lorsque ses paramètres sont bien choisis. La version équilibrée d'origine, elle,
        avait été cassée dès 1998 : c'est pour cela que le vinaigre est beaucoup plus nombreux que l'huile.
      </p>

      <H2 id="implementation">Sécurité de l'implémentation</H2>
      <p>Un bon schéma ne suffit pas : l'implémentation compte autant. Une version de production devrait notamment :</p>
      <ul>
        <li>être validée par les <strong>vecteurs de test officiels</strong> (KAT) ;</li>
        <li>s'exécuter en <strong>temps constant</strong>, pour ne rien révéler par la durée des calculs ;</li>
        <li>effacer les secrets de la mémoire et ne jamais les transmettre.</li>
      </ul>
      <Callout type="danger" title="Cette implémentation">
        Elle est écrite pour être lisible, pas pour résister à ces attaques : pas de temps constant, pas de validation KAT,
        et le serveur de démonstration détient les clés secrètes. Voir <Link to="/docs/limites">Limites</Link>.
      </Callout>
    </>
  );
}
