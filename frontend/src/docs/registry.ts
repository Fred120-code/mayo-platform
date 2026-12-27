import type { ComponentType } from "react";
import { Overview, QuickStart } from "./pages/intro";
import { Algorithms, Mayo, MqProblem, OilVinegar, Parameters, PostQuantum, Security, Signatures } from "./pages/mayo";
import { ApiPage, Architecture, Deploy, LabPage, Limits, Messages, Oscar, Rooms, Verdicts } from "./pages/platform";

export type DocPage = { slug: string; title: string; lead: string; component: ComponentType };
export type DocGroup = { title: string; pages: DocPage[] };

export const GROUPS: DocGroup[] = [
  {
    title: "Introduction",
    pages: [
      { slug: "", title: "Vue d'ensemble", lead: "Une plateforme pour comprendre la signature post-quantique MAYO en la manipulant.", component: Overview },
      { slug: "demarrage", title: "Démarrage rapide", lead: "Lancer le projet en local et faire une première démonstration.", component: QuickStart },
    ],
  },
  {
    title: "Signature MAYO",
    pages: [
      { slug: "post-quantique", title: "Pourquoi le post-quantique", lead: "Ce que l'ordinateur quantique change pour les signatures numériques.", component: PostQuantum },
      { slug: "signatures", title: "Signatures numériques", lead: "Clés, garanties et confiance : les bases avant MAYO.", component: Signatures },
      { slug: "probleme-mq", title: "Le problème MQ", lead: "Résoudre un système d'équations quadratiques : le problème difficile derrière MAYO.", component: MqProblem },
      { slug: "huile-vinaigre", title: "Huile et vinaigre", lead: "La trappe qui permet au signataire, et à lui seul, de résoudre le système.", component: OilVinegar },
      { slug: "mayo", title: "MAYO et le whipping", lead: "Comment MAYO obtient des clés compactes en fouettant plusieurs copies du système.", component: Mayo },
      { slug: "parametres", title: "Paramètres MAYO1", lead: "Les valeurs utilisées par la plateforme et l'origine de chaque taille.", component: Parameters },
      { slug: "algorithmes", title: "Les trois algorithmes", lead: "Génération des clés, signature et vérification, étape par étape.", component: Algorithms },
      { slug: "securite", title: "Sécurité", lead: "Sur quoi repose la sécurité de MAYO, et ce qu'il faut pour une implémentation sûre.", component: Security },
    ],
  },
  {
    title: "La plateforme",
    pages: [
      { slug: "architecture", title: "Architecture", lead: "Du navigateur au moteur MAYO : comment le projet est organisé.", component: Architecture },
      { slug: "salles", title: "Salles et rôles", lead: "Alice, Bob, Oscar, et la vie d'une salle.", component: Rooms },
      { slug: "messages", title: "Messages signés", lead: "Le format MAYO-MSG-1 : ce que couvre exactement la signature.", component: Messages },
      { slug: "verdicts", title: "Verdicts", lead: "Comment le serveur décide si un message est authentique.", component: Verdicts },
      { slug: "oscar", title: "Les attaques d'Oscar", lead: "Intercepter, modifier, injecter, rejouer : et ce que chaque attaque provoque.", component: Oscar },
      { slug: "laboratoire", title: "Laboratoire", lead: "Observer MAYO1 en action : tailles, durées et étapes internes.", component: LabPage },
    ],
  },
  {
    title: "Référence",
    pages: [
      { slug: "api", title: "API et WebSocket", lead: "Les routes HTTP et les événements temps réel.", component: ApiPage },
      { slug: "deploiement", title: "Déploiement", lead: "Une image Docker, un service, une adresse.", component: Deploy },
      { slug: "limites", title: "Limites", lead: "Ce que la plateforme ne fait pas, et comment aller plus loin.", component: Limits },
    ],
  },
];

export const PAGES = GROUPS.flatMap((g) => g.pages.map((p) => ({ ...p, group: g.title })));
export const href = (slug: string) => (slug ? `/docs/${slug}` : "/docs");
