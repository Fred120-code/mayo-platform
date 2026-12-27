import { useId, type ReactNode } from "react";

/* Petits outils de dessin partagés par les schémas. Toutes les couleurs
   viennent des jetons Tailwind (ink, mist, accent, moss, brick, warn). */

type Tone = "plain" | "accent" | "soft" | "ok" | "ko" | "warn" | "ghost";
const TONE: Record<Tone, { rect: string; title: string; sub: string }> = {
  plain: { rect: "fill-white stroke-mist", title: "fill-ink", sub: "fill-muted" },
  accent: { rect: "fill-accent stroke-accent", title: "fill-white", sub: "fill-white/75" },
  soft: { rect: "fill-[#eef2f7] stroke-[#c9d4e3]", title: "fill-ink", sub: "fill-muted" },
  ok: { rect: "fill-[#edf6f0] stroke-moss/50", title: "fill-moss", sub: "fill-moss/80" },
  ko: { rect: "fill-[#fbefee] stroke-brick/40", title: "fill-brick", sub: "fill-brick/80" },
  warn: { rect: "fill-[#fbf4ea] stroke-warn/50", title: "fill-warn", sub: "fill-warn/80" },
  ghost: { rect: "fill-white/0 stroke-stone", title: "fill-ink", sub: "fill-muted" },
};

function Box({ x, y, w, h, title, sub, tone = "plain", dashed, mono }: {
  x: number; y: number; w: number; h: number; title: ReactNode; sub?: ReactNode; tone?: Tone; dashed?: boolean; mono?: boolean;
}) {
  const t = TONE[tone];
  const cy = y + h / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={4} className={t.rect} strokeWidth={1} strokeDasharray={dashed ? "4 3" : undefined} />
      <text x={x + w / 2} y={sub ? cy - 4 : cy + 4} textAnchor="middle"
        className={`${t.title} ${mono ? "font-mono" : ""} text-[12.5px] font-semibold`}>{title}</text>
      {sub && <text x={x + w / 2} y={cy + 13} textAnchor="middle" className={`${t.sub} font-mono text-[10.5px]`}>{sub}</text>}
    </g>
  );
}

function useMarker() {
  const id = useId().replace(/:/g, "");
  const defs = (
    <defs>
      <marker id={`a${id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" className="fill-stone" />
      </marker>
    </defs>
  );
  return { defs, end: `url(#a${id})` };
}

function Path({ d, marker, start, dashed, className = "stroke-stone" }: {
  d: string; marker?: string; start?: boolean; dashed?: boolean; className?: string;
}) {
  return <path d={d} fill="none" strokeWidth={1.25} className={className} markerEnd={marker}
    markerStart={start ? marker : undefined} strokeDasharray={dashed ? "4 3" : undefined} />;
}

function Label({ x, y, children, anchor = "middle", className = "fill-muted" }: {
  x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end"; className?: string;
}) {
  return <text x={x} y={y} textAnchor={anchor} className={`text-[11px] ${className}`}>{children}</text>;
}

const svgClass = "block h-auto w-full select-none";

/* ---------- Alice, Bob et Oscar sur le canal ---------- */

export function ChannelDiagram() {
  const { defs, end } = useMarker();
  return (
    <svg viewBox="0 0 720 240" className={svgClass} role="img" aria-label="Alice envoie un message signé à Bob ; Oscar se trouve sur le canal">
      {defs}
      <Path d="M95 84 C95 22 625 22 625 84" dashed marker={end} />
      <rect x={232} y={18} width={256} height={22} rx={3} className="fill-white" />
      <Label x={360} y={33}>empreinte de la clé publique · autre canal</Label>

      <Box x={20} y={84} w={150} h={58} title="Alice" sub="signe avec sk" tone="accent" />
      <Box x={550} y={84} w={150} h={58} title="Bob" sub="vérifie avec pk" />
      <Path d="M170 113 L548 113" marker={end} />
      <Box x={276} y={101} w={168} h={24} title="message ‖ signature" mono />
      <Label x={222} y={105}>canal non sûr</Label>

      <Path d="M360 176 L360 127" marker={end} className="stroke-warn" />
      <Box x={250} y={176} w={220} h={50} title="Oscar" sub="intercepte · modifie · rejoue" tone="warn" dashed />
    </svg>
  );
}

/* ---------- Signer puis vérifier ---------- */

export function SignVerifyDiagram() {
  const { defs, end } = useMarker();
  return (
    <svg viewBox="0 0 760 270" className={svgClass} role="img" aria-label="Flux de signature puis de vérification">
      {defs}
      <Label x={20} y={20} anchor="start" className="fill-muted font-mono uppercase tracking-wider">Signature · Alice</Label>
      <Box x={20} y={34} w={130} h={48} title="Message m" sub="texte ou fichier" />
      <Path d="M150 58 L194 58" marker={end} />
      <Box x={196} y={34} w={160} h={48} title="Signer" sub="avec la clé secrète sk" tone="accent" />
      <Path d="M356 58 L400 58" marker={end} />
      <Box x={402} y={34} w={150} h={48} title="Signature σ" sub="321 octets" tone="soft" />

      <Path d="M477 82 L477 122 L85 122 L85 162" dashed marker={end} />
      <rect x={232} y={112} width={150} height={20} className="fill-white" />
      <Label x={307} y={126}>transmis avec m et pk</Label>

      <Label x={20} y={155} anchor="start" className="fill-muted font-mono uppercase tracking-wider">Vérification · Bob</Label>
      <Box x={20} y={164} w={130} h={48} title="m + σ + pk" mono />
      <Path d="M150 188 L194 188" marker={end} />
      <Box x={196} y={164} w={160} h={48} title="Vérifier" sub="avec la clé publique pk" tone="soft" />
      <Path d="M356 180 C390 180 390 160 428 160" marker={end} />
      <Path d="M356 196 C390 196 390 222 428 222" marker={end} />
      <Box x={430} y={140} w={150} h={38} title="Valide" sub="authentique et intact" tone="ok" />
      <Box x={430} y={204} w={150} h={38} title="Invalide" sub="modifié ou falsifié" tone="ko" />
      <Label x={600} y={164} anchor="start">le contenu vient bien</Label>
      <Label x={600} y={178} anchor="start">du détenteur de sk</Label>
      <Label x={600} y={226} anchor="start">un seul octet changé</Label>
      <Label x={600} y={240} anchor="start">suffit à échouer</Label>
    </svg>
  );
}

/* ---------- Fonction à trappe ---------- */

export function TrapdoorDiagram() {
  const { defs, end } = useMarker();
  return (
    <svg viewBox="0 0 720 210" className={svgClass} role="img" aria-label="Évaluer P est facile, l'inverser est difficile sans la trappe">
      {defs}
      <Box x={30} y={64} w={170} h={64} title="x ∈ F₁₆⁶⁶" sub="66 inconnues" />
      <Box x={520} y={64} w={170} h={64} title="y ∈ F₁₆⁶⁴" sub="64 valeurs" />
      <Path d="M200 84 L518 84" marker={end} className="stroke-moss" />
      <Label x={360} y={74} className="fill-moss font-medium">évaluer P(x) : facile, pour tout le monde</Label>
      <Path d="M520 110 L202 110" marker={end} className="stroke-brick" />
      <Label x={360} y={128} className="fill-brick font-medium">retrouver x à partir de y : difficile (problème MQ)</Label>
      <rect x={210} y={152} width={300} height={40} rx={4} className="fill-accent stroke-accent" />
      <text x={360} y={177} textAnchor="middle" className="fill-white text-[12px] font-medium">avec la trappe secrète O : facile</text>
    </svg>
  );
}

/* ---------- Le vecteur huile + vinaigre ---------- */

export function OilVinegarVector() {
  const cells = Array.from({ length: 66 }, (_, i) => i);
  const x0 = 30, w = 10;
  return (
    <svg viewBox="0 0 720 130" className={svgClass} role="img" aria-label="66 variables : 58 de vinaigre et 8 d'huile">
      <Label x={30} y={22} anchor="start" className="fill-ink font-mono">x = (x₁, x₂, …, x₆₆)</Label>
      {cells.map((i) => (
        <rect key={i} x={x0 + i * w} y={36} width={w - 1.5} height={30} rx={1.5}
          className={i < 58 ? "fill-[#e3e9f1] stroke-[#c9d4e3]" : "fill-accent stroke-accent"} strokeWidth={0.75} />
      ))}
      <path d={`M${x0} 78 v6 h${58 * w - 4} v-6`} fill="none" className="stroke-stone" />
      <path d={`M${x0 + 58 * w} 78 v6 h${8 * w - 2} v-6`} fill="none" className="stroke-accent" />
      <Label x={x0 + 29 * w} y={102}>vinaigre : v = 58 variables, choisies au hasard</Label>
      <Label x={x0 + 62 * w} y={102} className="fill-accent font-medium">huile : o = 8</Label>
      <Label x={x0 + 62 * w} y={116} className="fill-accent">les inconnues</Label>
    </svg>
  );
}

/* ---------- Structure en blocs des matrices publiques ---------- */

export function BlockMatrixDiagram() {
  return (
    <svg viewBox="0 0 720 230" className={svgClass} role="img" aria-label="Matrice publique en blocs P1, P2 et P3">
      <text x={20} y={118} className="fill-ink font-mono text-[15px]">Pᵢ =</text>
      <path d="M66 20 h-6 v190 h6 M266 20 h6 v190 h-6" fill="none" className="stroke-ink" strokeWidth={1.25} />
      <rect x={70} y={24} width={135} height={135} className="fill-[#e3e9f1] stroke-[#c9d4e3]" />
      <text x={137} y={88} textAnchor="middle" className="fill-ink font-mono text-[15px]">P₁</text>
      <text x={137} y={106} textAnchor="middle" className="fill-muted font-mono text-[10px]">58 × 58</text>
      <rect x={205} y={24} width={58} height={135} className="fill-[#d4deea] stroke-[#c9d4e3]" />
      <text x={234} y={88} textAnchor="middle" className="fill-ink font-mono text-[15px]">P₂</text>
      <text x={234} y={106} textAnchor="middle" className="fill-muted font-mono text-[10px]">58 × 8</text>
      <rect x={70} y={159} width={135} height={47} className="fill-white stroke-mist" strokeDasharray="4 3" />
      <text x={137} y={188} textAnchor="middle" className="fill-stone font-mono text-[15px]">0</text>
      <rect x={205} y={159} width={58} height={47} className="fill-accent stroke-accent" />
      <text x={234} y={187} textAnchor="middle" className="fill-white font-mono text-[14px]">P₃</text>

      <g className="text-[12.5px]">
        <text x={310} y={44} className="fill-ink font-semibold">64 matrices, une par équation</text>
        <text x={310} y={64} className="fill-muted">pᵢ(x) = xᵀ · Pᵢ · x, pour i = 1 … 64</text>
        <text x={310} y={100} className="fill-ink font-semibold">P₁, P₂ : tirées d'une graine publique</text>
        <text x={310} y={120} className="fill-muted">elles ne sont jamais stockées, seulement recalculées</text>
        <text x={310} y={156} className="fill-ink font-semibold">P₃ : calculée avec le secret O</text>
        <text x={310} y={176} className="fill-muted font-mono text-[11.5px]">P₃ = Upper(Oᵀ·P₁·O + Oᵀ·P₂)</text>
        <text x={310} y={196} className="fill-muted">c'est ce qui fait s'annuler P sur l'espace d'huile</text>
      </g>
    </svg>
  );
}

/* ---------- Le whipping de MAYO ---------- */

export function WhippingDiagram() {
  const { defs, end } = useMarker();
  const cols = Array.from({ length: 9 }, (_, i) => i);
  return (
    <svg viewBox="0 0 800 270" className={svgClass} role="img" aria-label="Neuf blocs de signature combinés par les matrices E">
      {defs}
      {cols.map((i) => {
        const x = 30 + i * 44;
        return (
          <g key={i}>
            <rect x={x} y={30} width={28} height={124} rx={2} className="fill-[#e3e9f1] stroke-[#c9d4e3]" strokeWidth={0.75} />
            <rect x={x} y={154} width={28} height={20} rx={2} className="fill-accent stroke-accent" strokeWidth={0.75} />
            <text x={x + 14} y={194} textAnchor="middle" className="fill-ink font-mono text-[12px]">s{"₁₂₃₄₅₆₇₈₉"[i]}</text>
          </g>
        );
      })}
      <Label x={30} y={18} anchor="start" className="fill-muted">k = 9 blocs de 66 coordonnées (vinaigre + huile)</Label>
      <Path d="M420 102 L478 102" marker={end} />
      <Box x={480} y={66} w={150} h={72} title="Combinaison" sub="matrices E « émulsifiantes »" tone="soft" />
      <Path d="M630 102 L668 102" marker={end} />
      <Box x={670} y={78} w={110} h={48} title="P*(s)" sub="∈ F₁₆⁶⁴" tone="accent" />

      <line x1={30} y1={218} x2={780} y2={218} className="stroke-mist" />
      <g className="text-[12px]">
        <text x={30} y={242} className="fill-ink"><tspan className="font-mono font-medium">9 × 66 = 594</tspan> inconnues dans la signature</text>
        <text x={330} y={242} className="fill-ink"><tspan className="font-mono font-medium">9 × 8 = 72</tspan> inconnues d'huile</text>
        <text x={560} y={242} className="fill-ink"><tspan className="font-mono font-medium">72 ≥ 64</tspan> équations à satisfaire</text>
      </g>
    </svg>
  );
}

/* ---------- Génération des clés ---------- */

export function KeygenDiagram() {
  const { defs, end } = useMarker();
  return (
    <svg viewBox="0 0 820 300" className={svgClass} role="img" aria-label="Dérivation des clés MAYO à partir de seed_sk">
      {defs}
      <Box x={20} y={117} w={130} h={56} title="seed_sk" sub="24 o · secret" tone="accent" mono />
      <Path d="M150 145 L178 145" marker={end} />
      <Box x={180} y={125} w={100} h={40} title="SHAKE256" tone="ghost" mono />
      <Path d="M280 138 C300 138 300 65 318 65" marker={end} />
      <Path d="M280 152 C300 152 300 225 318 225" marker={end} />
      <Box x={320} y={40} w={130} h={50} title="seed_pk" sub="16 o · public" mono />
      <Box x={320} y={200} w={130} h={50} title="O" sub="58 × 8 · secret" tone="warn" mono />

      <Path d="M450 65 L478 65" marker={end} />
      <Box x={480} y={45} w={110} h={40} title="AES-128-CTR" tone="ghost" mono />
      <Path d="M590 65 L618 65" marker={end} />
      <Box x={620} y={40} w={180} h={50} title="P₁, P₂" sub="64 matrices chacune" mono />

      <Path d="M450 225 L478 225" marker={end} />
      <Path d="M700 90 L620 198" marker={end} />
      <Box x={480} y={200} w={170} h={50} title="P₃" sub="Upper(OᵀP₁O + OᵀP₂)" tone="soft" mono />
      <Path d="M650 225 L678 225" marker={end} />
      <Box x={680} y={200} w={120} h={50} title="cpk" sub="seed_pk ‖ P₃" tone="accent" mono />

      <Label x={410} y={285}>Clé secrète compacte = seed_sk (24 o). Clé publique compacte = 16 + 1152 = 1168 o. Le reste se recalcule.</Label>
    </svg>
  );
}

/* ---------- Format d'un message signé ---------- */

export function EnvelopeDiagram() {
  const fields = ["MAYO-MSG-1", "msg_id", "ts", "kind", "name", "sender", "recipient"];
  return (
    <svg viewBox="0 0 800 220" className={svgClass} role="img" aria-label="Octets signés : longueur, en-tête JSON et contenu">
      <Label x={20} y={22} anchor="start" className="fill-muted font-mono uppercase tracking-wider">octets signés</Label>
      <Box x={20} y={32} w={86} h={56} title="longueur" sub="4 o" />
      <rect x={106} y={32} width={476} height={56} className="fill-[#eef2f7] stroke-[#c9d4e3]" />
      {fields.map((f, i) => (
        <g key={f}>
          {i > 0 && <line x1={106 + i * 68} y1={32} x2={106 + i * 68} y2={88} className="stroke-[#c9d4e3]" />}
          <text x={140 + i * 68} y={64} textAnchor="middle" className="fill-ink font-mono text-[10.5px]">{f}</text>
        </g>
      ))}
      <Box x={582} y={32} w={198} h={56} title="contenu" sub="texte ou fichier ≤ 3 Mo" />
      <path d="M20 98 v6 h760 v-6" fill="none" className="stroke-accent" />
      <Label x={400} y={122} className="fill-accent font-medium">tout est couvert par la signature : changer un champ la casse</Label>

      <Label x={20} y={152} anchor="start" className="fill-muted font-mono uppercase tracking-wider">joint au message</Label>
      <Box x={20} y={162} w={250} h={44} title="s" sub="297 o · 594 éléments de F₁₆" tone="accent" mono />
      <Box x={270} y={162} w={90} h={44} title="sel" sub="24 o" tone="accent" mono />
      <Label x={190} y={218} className="fill-muted">signature σ = 321 o</Label>
      <Box x={400} y={162} w={380} h={44} title="clé publique cpk" sub="1168 o · son empreinte SHA-256 est comparée" mono />
    </svg>
  );
}

/* ---------- Arbre de décision des verdicts ---------- */

export function VerdictTree() {
  const { defs, end } = useMarker();
  const qs: [string, string, string, Tone][] = [
    ["Signature et clé présentes ?", "non", "unsigned", "plain"],
    ["L'équation MAYO est vérifiée ?", "non", "invalid", "ko"],
    ["Identifiant déjà reçu ?", "oui", "replay", "warn"],
    ["Empreinte de confiance fournie ?", "non", "unconfirmed", "plain"],
  ];
  const cont = ["oui", "oui", "non", "oui"];
  return (
    <svg viewBox="0 0 760 450" className={svgClass} role="img" aria-label="Ordre des tests qui mène à chaque verdict">
      {defs}
      {qs.map(([q, out, verdict, tone], i) => {
        const y = 20 + i * 86;
        return (
          <g key={verdict}>
            <Box x={40} y={y} w={290} h={46} title={q} />
            <Path d={`M330 ${y + 23} L478 ${y + 23}`} marker={end} />
            <Label x={404} y={y + 17}>{out}</Label>
            <Box x={480} y={y + 3} w={200} h={40} title={verdict} tone={tone} mono />
            <Path d={`M185 ${y + 46} L185 ${y + 84}`} marker={end} />
            <Label x={200} y={y + 70} anchor="start">{cont[i]}</Label>
          </g>
        );
      })}
      <Box x={40} y={364} w={290} h={46} title="Empreinte = SHA-256(clé) ?" />
      <Path d="M330 380 C400 380 400 368 478 368" marker={end} />
      <Path d="M330 394 C400 394 400 418 478 418" marker={end} />
      <Label x={404} y={364}>oui</Label>
      <Label x={404} y={426}>non</Label>
      <Box x={480} y={348} w={200} h={40} title="authentic" tone="ok" mono />
      <Box x={480} y={398} w={200} h={40} title="unknown_key" tone="ko" mono />
    </svg>
  );
}

/* ---------- Architecture ---------- */

export function ArchitectureDiagram() {
  const { defs, end } = useMarker();
  const pages = ["Accueil", "Salle Alice / Bob", "Console d'Oscar", "Laboratoire", "Docs"];
  return (
    <svg viewBox="0 0 820 310" className={svgClass} role="img" aria-label="Architecture : navigateur React, serveur FastAPI et moteur MAYO">
      {defs}
      <rect x={20} y={20} width={220} height={270} rx={6} className="fill-white stroke-mist" />
      <text x={36} y={44} className="fill-ink text-[12.5px] font-semibold">Navigateur</text>
      <text x={36} y={60} className="fill-muted font-mono text-[10.5px]">React · Vite · TypeScript</text>
      {pages.map((p, i) => (
        <g key={p}>
          <rect x={36} y={76 + i * 40} width={188} height={30} rx={3} className="fill-paper stroke-mist" />
          <text x={50} y={95 + i * 40} className="fill-ink text-[11.5px]">{p}</text>
        </g>
      ))}

      <Path d="M242 118 L326 118" marker={end} start />
      <Label x={284} y={108}>HTTPS</Label>
      <Label x={284} y={134} className="fill-muted font-mono">/api</Label>
      <Path d="M242 208 L326 208" marker={end} start />
      <Label x={284} y={198}>WebSocket</Label>
      <Label x={284} y={224} className="fill-muted font-mono">/ws</Label>

      <rect x={330} y={20} width={470} height={270} rx={6} className="fill-white stroke-mist" />
      <text x={346} y={44} className="fill-ink text-[12.5px] font-semibold">Serveur</text>
      <text x={346} y={60} className="fill-muted font-mono text-[10.5px]">FastAPI · uvicorn · un seul worker</text>
      <Box x={346} y={80} w={200} h={78} title="realtime/" sub="salles · transit · verdicts" tone="soft" mono />
      <Box x={346} y={190} w={200} h={78} title="Mémoire du processus" sub="salles, clés, messages" dashed />
      <Box x={584} y={80} w={200} h={78} title="scheme/ · keys/" sub="keygen · sign · verify" tone="accent" mono />
      <Box x={584} y={190} w={200} h={78} title="core/ · crypto/" sub="GF(16) · matrices · SHAKE · AES" mono />
      <Path d="M546 119 L582 119" marker={end} />
      <Path d="M684 158 L684 188" marker={end} />
      <Path d="M446 158 L446 188" marker={end} start />
    </svg>
  );
}

/* ---------- Cycle de vie d'un message ---------- */

export function SequenceDiagram() {
  const { defs, end } = useMarker();
  const lanes: [string, number, Tone][] = [["Alice", 90, "accent"], ["Serveur", 320, "soft"], ["Oscar", 530, "warn"], ["Bob", 730, "plain"]];
  const msgs: [number, number, number, string, boolean?][] = [
    [96, 90, 320, "POST /messages · signé"],
    [136, 320, 530, "transit · copie du trafic", true],
    [216, 530, 320, "libérer · modifier · bloquer", true],
    [256, 320, 730, "message_received"],
    [296, 730, 320, "POST /verify + empreinte d'Alice"],
    [336, 320, 730, "verdict"],
    [370, 320, 90, "message_verified"],
  ];
  return (
    <svg viewBox="0 0 820 400" className={svgClass} role="img" aria-label="Chemin d'un message d'Alice à Bob en passant par le serveur et Oscar">
      {defs}
      {lanes.map(([n, x, tone]) => (
        <g key={n}>
          <line x1={x} y1={58} x2={x} y2={390} className="stroke-mist" strokeDasharray="3 4" />
          <Box x={x - 60} y={16} w={120} h={38} title={n} tone={tone} dashed={n === "Oscar"} />
        </g>
      ))}
      {msgs.map(([y, a, b, label, dashed]) => (
        <g key={label}>
          <Path d={`M${a} ${y} L${b + (b > a ? -3 : 3)} ${y}`} marker={end} dashed={dashed}
            className={dashed ? "stroke-warn" : "stroke-ink/60"} />
          <rect x={(a + b) / 2 - 92} y={y - 17} width={184} height={13} className="fill-white" />
          <Label x={(a + b) / 2} y={y - 7} className="fill-ink font-mono text-[10.5px]">{label}</Label>
        </g>
      ))}
      <rect x={455} y={160} width={150} height={34} rx={4} className="fill-[#fbf4ea] stroke-warn/50" />
      <Label x={530} y={175} className="fill-warn font-medium">interception active :</Label>
      <Label x={530} y={188} className="fill-warn">le message est retenu</Label>
    </svg>
  );
}

/* ---------- Comparaison de tailles (HTML, pour rester lisible sur mobile) ---------- */

type Scheme = { name: string; sig: number; pk: number; pq: boolean; me?: boolean };
const SCHEMES: Scheme[] = [
  { name: "MAYO1 (cette plateforme)", sig: 321, pk: 1168, pq: true, me: true },
  { name: "Falcon-512", sig: 666, pk: 897, pq: true },
  { name: "ML-DSA-44 (Dilithium)", sig: 2420, pk: 1312, pq: true },
  { name: "SLH-DSA-128s (SPHINCS+)", sig: 7856, pk: 32, pq: true },
  { name: "Ed25519", sig: 64, pk: 32, pq: false },
  { name: "RSA-2048", sig: 256, pk: 256, pq: false },
];

function Bars({ metric, title }: { metric: "sig" | "pk"; title: string }) {
  const max = Math.max(...SCHEMES.map((s) => s[metric]));
  return (
    <div>
      <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">{title}</p>
      <div className="space-y-2.5">
        {SCHEMES.map((s) => (
          <div key={s.name} className="grid grid-cols-[150px_1fr] items-center gap-3 text-[13px] sm:grid-cols-[190px_1fr]">
            <span className={`truncate ${s.me ? "font-semibold text-ink" : "text-muted"}`}>{s.name}</span>
            <div className="flex items-center gap-2">
              <div className={`h-3.5 rounded-sm ${s.me ? "bg-accent" : s.pq ? "bg-[#b7c5d8]" : "bg-mist"}`}
                style={{ width: `${Math.max((s[metric] / max) * 100, 0.8)}%` }} />
              <span className="shrink-0 font-mono text-xs text-ink">{s[metric].toLocaleString("fr-FR")} o</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SizeComparison() {
  return (
    <figure className="not-prose rounded-md border border-mist bg-white p-5">
      <div className="grid gap-8">
        <Bars metric="sig" title="Taille de la signature" />
        <Bars metric="pk" title="Taille de la clé publique" />
      </div>
      <figcaption className="mt-5 flex flex-wrap gap-x-5 gap-y-1 border-t border-mist pt-3 text-xs text-muted">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-accent" />MAYO1</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#b7c5d8]" />autres post-quantiques</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-mist" />classiques, cassables par un ordinateur quantique</span>
        <span className="w-full">Ordres de grandeur publiés par les auteurs des schémas ; MAYO1 : tailles mesurées sur cette implémentation.</span>
      </figcaption>
    </figure>
  );
}

/* ---------- Classique contre post-quantique (HTML) ---------- */

export function ThreatComparison() {
  return (
    <div className="not-prose grid gap-3 sm:grid-cols-2">
      {[
        {
          tag: "Aujourd'hui", name: "RSA, ECDSA, Ed25519", base: "Factorisation, logarithme discret",
          q: "Algorithme de Shor : résolu en temps polynomial", verdict: "Signatures falsifiables", ok: false,
        },
        {
          tag: "Post-quantique", name: "MAYO, ML-DSA, Falcon…", base: "Systèmes quadratiques (MAYO), réseaux euclidiens…",
          q: "Aucun algorithme quantique efficace connu", verdict: "Signatures sûres", ok: true,
        },
      ].map((c) => (
        <div key={c.tag} className={`rounded-md border bg-white p-4 ${c.ok ? "border-moss/40" : "border-mist"}`}>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">{c.tag}</p>
          <p className="mt-1 font-semibold text-ink">{c.name}</p>
          <dl className="mt-3 space-y-2 text-sm">
            <div><dt className="text-xs text-muted">Repose sur</dt><dd>{c.base}</dd></div>
            <div><dt className="text-xs text-muted">Face à un ordinateur quantique</dt><dd>{c.q}</dd></div>
          </dl>
          <p className={`mt-3 inline-block rounded-sm border px-2 py-0.5 font-mono text-xs uppercase
            ${c.ok ? "border-moss/40 text-moss" : "border-brick/40 text-brick"}`}>{c.verdict}</p>
        </div>
      ))}
    </div>
  );
}

/* ---------- Empreinte (HTML) ---------- */

export function FingerprintFlow() {
  return (
    <div className="not-prose flex flex-col items-stretch gap-2 rounded-md border border-mist bg-white p-4 font-mono text-[12.5px] sm:flex-row sm:items-center">
      <span className="truncate rounded border border-mist bg-paper px-2.5 py-1.5 sm:max-w-[200px]">cpk = 3f9a01c4e7…  (1168 o)</span>
      <span className="text-center text-stone">→ SHA-256 →</span>
      <span className="truncate rounded border border-mist bg-paper px-2.5 py-1.5 sm:max-w-[170px]">a2141057823419208c…</span>
      <span className="text-center text-stone">→ 16 premiers →</span>
      <span className="rounded border border-accent bg-accent px-2.5 py-1.5 text-center text-white">A214-1057-8234-1920</span>
    </div>
  );
}

/* ---------- Flux horizontal générique (HTML) ---------- */

export function Flow({ items }: { items: { title: string; detail?: string; tone?: "accent" | "plain" }[] }) {
  return (
    <div className="not-prose flex flex-col gap-2 md:flex-row md:items-stretch">
      {items.map((it, i) => (
        <div key={it.title} className="flex flex-col items-stretch gap-2 md:flex-1 md:flex-row md:items-center">
          <div className={`flex-1 rounded-md border p-3 ${it.tone === "accent" ? "border-accent bg-accent text-white" : "border-mist bg-white"}`}>
            <p className="text-[13px] font-semibold">{it.title}</p>
            {it.detail && <p className={`mt-1 font-mono text-[11.5px] leading-5 ${it.tone === "accent" ? "text-white/75" : "text-muted"}`}>{it.detail}</p>}
          </div>
          {i < items.length - 1 && <span className="text-center text-stone md:px-0.5" aria-hidden>
            <span className="md:hidden">↓</span><span className="hidden md:inline">→</span></span>}
        </div>
      ))}
    </div>
  );
}
