import type { ReactNode } from "react";
import { Link } from "react-router-dom";

const SECTIONS = [
  { id: "sujet", title: "Le sujet" },
  { id: "signature", title: "Signature numérique" },
  { id: "mayo", title: "MAYO en bref" },
  { id: "operations", title: "Les trois opérations" },
  { id: "plateforme", title: "La plateforme" },
  { id: "verdicts", title: "Les verdicts" },
  { id: "parcours", title: "Parcours conseillé" },
  { id: "limites", title: "Limites" },
];

const VERDICTS: [string, string, string][] = [
  ["authentic", "Authentique", "Le contenu est intact et la clé correspond à l'empreinte de confiance."],
  ["invalid", "Invalide", "Le contenu ou la signature a été modifié en route."],
  ["unknown_key", "Clé inconnue", "La signature est valide, mais avec une autre clé que celle attendue : usurpation d'identité."],
  ["unsigned", "Non signé", "Le message ne porte aucune signature."],
  ["replay", "Rejeu", "La signature est valide, mais ce message a déjà été reçu."],
  ["unconfirmed", "Non confirmé", "La signature est valide, mais aucune empreinte de confiance n'a été fournie pour la comparer."],
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 border-t border-mist pt-8">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-ink/90">{children}</div>
    </section>
  );
}

function Term({ children }: { children: ReactNode }) {
  return <code className="rounded-sm bg-paper px-1 py-0.5 font-mono text-[0.85em]">{children}</code>;
}

export default function Docs() {
  return (
    <div className="grid gap-10 lg:grid-cols-[200px_1fr]">
      <nav aria-label="Sommaire" className="lg:sticky lg:top-6 lg:self-start">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Sommaire</p>
        <ol className="space-y-1.5 text-sm">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="text-muted hover:text-ink">{s.title}</a>
            </li>
          ))}
        </ol>
      </nav>

      <article className="max-w-3xl space-y-8">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Documentation</h1>
          <p className="mt-3 leading-relaxed text-muted">
            Ce que l'on étudie, pourquoi c'est important, et comment la plateforme permet de l'observer concrètement.
          </p>
        </header>

        <Section id="sujet" title="Le sujet : la signature post-quantique">
          <p>
            Aujourd'hui, la plupart des signatures numériques (RSA, ECDSA) reposent sur des problèmes mathématiques,
            comme la factorisation, qu'un ordinateur quantique suffisamment puissant saurait résoudre rapidement grâce à
            l'algorithme de Shor. Ce jour-là, ces signatures pourront être falsifiées.
          </p>
          <p>
            La cryptographie <strong>post-quantique</strong> remplace ces fondations par des problèmes que l'on pense
            difficiles même pour un ordinateur quantique. Le NIST (l'organisme de normalisation américain) mène une
            compétition pour choisir de nouveaux standards. <strong>MAYO</strong> est l'un des candidats retenus pour les
            signatures.
          </p>
        </Section>

        <Section id="signature" title="Rappel : à quoi sert une signature numérique">
          <p>Une signature numérique garantit deux choses au destinataire d'un message :</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>l'authenticité</strong> : le message vient bien de la personne qui prétend l'avoir envoyé ;</li>
            <li><strong>l'intégrité</strong> : le message n'a pas été modifié en chemin.</li>
          </ul>
          <p>
            Chaque participant possède une <strong>clé secrète</strong>, qui sert à signer, et une <strong>clé publique</strong>,
            qui permet à tout le monde de vérifier. Pour être sûr que la clé publique reçue est la bonne, on compare son
            <strong> empreinte</strong> (un court résumé de la clé) avec celle obtenue par un autre canal : de vive voix, par
            téléphone, etc.
          </p>
        </Section>

        <Section id="mayo" title="MAYO en bref">
          <p>
            MAYO est une signature <strong>multivariée</strong> : sa sécurité repose sur la difficulté de résoudre un grand
            système d'équations quadratiques à plusieurs variables. Résoudre un tel système au hasard est très difficile ;
            MAYO cache dedans une structure secrète, appelée <strong>huile et vinaigre</strong> (Oil and Vinegar), qui
            rend la résolution facile uniquement pour celui qui la connaît.
          </p>
          <p>
            Sa particularité est le <strong>whipping</strong> (« fouettage ») : on combine plusieurs copies (k) du système
            pour pouvoir utiliser un espace d'huile très petit. Résultat : des clés et des signatures bien plus compactes que
            dans l'Oil and Vinegar classique.
          </p>
          <p>
            La plateforme utilise le jeu de paramètres <strong>MAYO1</strong> : corps fini à 16 éléments (q = 16),
            66 variables, 64 équations, huile de dimension 8, 9 copies. Une signature pèse <Term>321 o</Term>, une clé
            publique compacte <Term>1168 o</Term> et une clé secrète compacte seulement <Term>24 o</Term>.
          </p>
        </Section>

        <Section id="operations" title="Les trois opérations">
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              <strong>Génération de clés.</strong> À partir d'une graine aléatoire, on fabrique la structure secrète (l'espace
              d'huile) et le système public d'équations qui la cache.
            </li>
            <li>
              <strong>Signature.</strong> Le message est haché, puis le signataire utilise sa connaissance de l'huile pour trouver
              une solution du système public qui correspond à ce haché. Cette solution est la signature.
            </li>
            <li>
              <strong>Vérification.</strong> Le destinataire injecte la signature dans le système public et vérifie que le
              résultat est bien le haché du message. Aucun secret n'est nécessaire.
            </li>
          </ol>
          <p>
            Le <Link to="/lab" className="text-accent underline underline-offset-2">laboratoire</Link> déroule ces trois étapes
            pas à pas, avec les valeurs intermédiaires.
          </p>
        </Section>

        <Section id="plateforme" title="Ce que permet la plateforme">
          <p>La plateforme met en scène trois personnages classiques de la cryptographie :</p>
          <dl className="divide-y divide-mist border-y border-mist">
            {[
              ["Alice", "L'expéditrice. Elle crée une salle, génère ses clés et envoie des messages ou des fichiers signés avec MAYO1."],
              ["Bob", "Le destinataire. Il rejoint la salle avec le code d'Alice, vérifie chaque message en fournissant l'empreinte de confiance d'Alice, et peut lui répondre."],
              ["Oscar", "L'attaquant placé au milieu du canal. Il voit tout le trafic et peut intercepter, modifier, bloquer, injecter ou rejouer des messages."],
            ].map(([name, text]) => (
              <div key={name} className="grid gap-1 py-3 sm:grid-cols-[100px_1fr]">
                <dt className="font-mono font-medium">{name}</dt>
                <dd className="text-sm text-muted">{text}</dd>
              </div>
            ))}
          </dl>
          <p>
            Les échanges se font en temps réel. À chaque vérification, une animation montre le chemin suivi (haché du message,
            évaluation du système public, comparaison) et l'endroit exact où la vérification échoue si Oscar est intervenu.
          </p>
        </Section>

        <Section id="verdicts" title="Les verdicts de vérification">
          <p>Quand Bob vérifie un message, la plateforme rend l'un des verdicts suivants :</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted">
                  <th className="py-2 pr-4 font-medium">Code</th>
                  <th className="py-2 pr-4 font-medium">Verdict</th>
                  <th className="py-2 font-medium">Signification</th>
                </tr>
              </thead>
              <tbody>
                {VERDICTS.map(([code, label, text]) => (
                  <tr key={code} className="border-t border-mist align-top">
                    <td className="py-2 pr-4 font-mono">{code}</td>
                    <td className="py-2 pr-4 whitespace-nowrap">{label}</td>
                    <td className="py-2 text-muted">{text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            La signature couvre le contenu mais aussi l'identifiant du message, son horodatage, l'expéditeur et le destinataire :
            Oscar ne peut donc ni changer un seul octet ni réutiliser une signature ailleurs sans être détecté.
          </p>
        </Section>

        <Section id="parcours" title="Parcours conseillé">
          <ol className="list-decimal space-y-2 pl-5">
            <li>Sur l'<Link to="/" className="text-accent underline underline-offset-2">accueil</Link>, crée une salle en tant qu'Alice et note le code.</li>
            <li>Dans un autre onglet, rejoins la salle en tant que Bob. Chacun génère ses clés et échange son empreinte.</li>
            <li>Alice envoie un message signé ; Bob le vérifie : verdict <Term>authentic</Term>.</li>
            <li>Ouvre la <Link to="/oscar" className="text-accent underline underline-offset-2">console d'Oscar</Link>, active l'interception et modifie le prochain message : verdict <Term>invalid</Term>.</li>
            <li>Rejoue un ancien message : verdict <Term>replay</Term>. Injecte un message signé avec la clé d'Oscar : verdict <Term>unknown_key</Term>.</li>
          </ol>
        </Section>

        <Section id="limites" title="Limites">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              C'est un projet <strong>pédagogique</strong> : l'implémentation de MAYO n'est pas validée par les vecteurs de test
              officiels et ne doit protéger aucune donnée réelle.
            </li>
            <li>Pour simplifier la démonstration, le serveur détient les clés secrètes des participants.</li>
            <li>Les salles sont gardées en mémoire et disparaissent au redémarrage du serveur.</li>
          </ul>
        </Section>
      </article>
    </div>
  );
}
