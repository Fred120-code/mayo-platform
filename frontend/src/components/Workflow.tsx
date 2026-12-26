import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { TraceStep } from "../lib/types";
import { Badge, Button } from "./ui";

export const LABELS: Record<string, string> = {
  seed_sk_drawn: "Graine secrète seed_sk",
  key_material_derived: "Dérivation de seed_pk et de O",
  oil_matrix_decoded: "Matrice O décodée",
  p1_p2_expanded: "P1 et P2 par AES-128-CTR",
  p3_computed: "Calcul de P3",
  p3_encoded: "Encodage de P3",
  keys_assembled: "Assemblage des clés",
  public_key_expanded: "Clé publique étendue",
  secret_key_expanded: "Clé secrète étendue",
  secret_key_prepared: "Clé secrète chargée",
  message_digest: "Digest du message",
  salt_generated: "Sel dérivé",
  target_derived: "Cible t",
  emulsifier_loaded: "Matrices E",
  attempt_values_generated: "Blocs vinegar v et aléa r",
  intermediate_matrices_built: "Matrices M et produits W",
  linear_system_built: "Système A·x = y",
  sample_solution: "SampleSolution",
  signature_encoded: "Signature encodée",
  signing_failed: "Échec de la signature",
  message_normalized: "Message normalisé",
  public_key_parsed: "Clé publique lue",
  signature_length_checked: "Longueur de la signature",
  signature_split: "Séparation vecteur et sel",
  signature_vector_decoded: "Vecteur s décodé",
  signature_blocks_partitioned: "Blocs s₁ à s₉",
  message_digest_computed: "Digest du message",
  quadratic_form_evaluated: "Forme quadratique évaluée",
  verification_compared: "Comparaison avec t",
  input_rejected: "Entrée rejetée",
};

const STATUS: Record<string, [string, "info" | "ok" | "warn" | "ko"]> = {
  completed: ["terminée", "info"],
  solved: ["solution trouvée", "ok"],
  accepted: ["acceptée", "ok"],
  inconsistent: ["système sans solution", "warn"],
  rejected: ["rejetée", "ko"],
  failed: ["échec", "ko"],
};

const fmt = (v: unknown): string =>
  v === null || v === undefined
    ? "—"
    : typeof v === "boolean"
      ? v
        ? "oui"
        : "non"
      : Array.isArray(v) || typeof v === "object"
        ? JSON.stringify(v)
        : String(v);

function CountUp({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  useEffect(() => {
    if (reduce || value < 10) {
      setShown(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 600);
      setShown(Math.round(value * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduce]);
  return <>{shown}</>;
}

/** Animated block showing the SHAPE of a matrix (values are never traced). */
function ShapeViz({ name, dims }: { name: string; dims: number[] }) {
  const reduce = useReducedMotion();
  const [rows, cols] = dims.length === 1 ? [1, dims[0]] : dims.slice(-2);
  const layers = dims.length === 3 ? Math.min(4, dims[0]) : 1;
  const scale = 96 / Math.max(rows, cols);
  const w = Math.max(10, cols * scale);
  const h = Math.max(10, rows * scale);
  return (
    <div className="text-center text-xs text-muted">
      <div
        className="relative mx-auto mb-2"
        style={{ width: w + (layers - 1) * 7, height: h + (layers - 1) * 7 }}
      >
        {Array.from({ length: layers }, (_, k) => (
          <motion.div
            key={k}
            className="absolute overflow-hidden rounded-sm border-2 border-sky bg-sky/15"
            style={{
              width: w,
              height: h,
              left: k * 7,
              top: k * 7,
              backgroundImage:
                "linear-gradient(rgba(106,155,204,.35) 1px,transparent 1px),linear-gradient(90deg,rgba(106,155,204,.35) 1px,transparent 1px)",
              backgroundSize: "8px 8px",
            }}
            initial={reduce ? false : { scaleX: 0.15, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{
              delay: k * 0.09,
              type: "spring",
              stiffness: 140,
              damping: 18,
            }}
          >
            {!reduce && k === layers - 1 && (
              <motion.div
                className="absolute inset-y-0 w-4 bg-gradient-to-r from-transparent via-white/80 to-transparent"
                initial={{ x: -16 }}
                animate={{ x: w }}
                transition={{ duration: 1.2, delay: 0.3, repeat: 1 }}
              />
            )}
          </motion.div>
        ))}
      </div>
      {name} {dims.join(" × ")}
    </div>
  );
}

interface Props {
  steps: TraceStep[];
  outcome?: { ok: boolean; text: string } | null;
  autoplay?: boolean;
}

export function Workflow({ steps, outcome, autoplay = true }: Props) {
  const reduce = useReducedMotion();
  const [idx, setIdx] = useState(autoplay ? -1 : steps.length - 1);
  const [playing, setPlaying] = useState(autoplay);
  const [speed, setSpeed] = useState(1);
  const listRef = useRef<HTMLOListElement>(null);
  const last = steps.length - 1;

  useEffect(() => {
    setIdx(autoplay ? -1 : steps.length - 1);
    setPlaying(autoplay);
  }, [steps, autoplay]);
  useEffect(() => {
    if (!playing) return;
    if (idx >= last) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setIdx((i) => i + 1), 1000 / speed);
    return () => window.clearTimeout(timer);
  }, [playing, idx, speed, last]);
  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({
        block: "nearest",
        behavior: reduce ? "auto" : "smooth",
      });
  }, [idx, reduce]);

  if (!steps.length)
    return <p className="text-sm text-muted">Aucun workflow pour l'instant.</p>;
  const current = steps[idx];
  const go = (i: number) => {
    setPlaying(false);
    setIdx(Math.max(-1, Math.min(last, i)));
  };

  let previousAttempt: number | null = null;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          className="!px-4 !py-2"
          disabled={idx < 0}
          onClick={() => go(idx - 1)}
        >
          Précédent
        </Button>
        <Button
          className="!px-5 !py-2"
          onClick={() =>
            playing
              ? setPlaying(false)
              : (idx >= last && setIdx(-1), setPlaying(true))
          }
        >
          {playing ? "Pause" : "Lecture"}
        </Button>
        <Button
          variant="ghost"
          className="!px-4 !py-2"
          disabled={idx >= last}
          onClick={() => go(idx + 1)}
        >
          Suivant
        </Button>
        <input
          type="range"
          min={-1}
          max={last}
          value={idx}
          onChange={(e) => go(Number(e.target.value))}
          aria-label="Position dans le workflow"
          className="min-w-[8rem] flex-1 accent-accent"
        />
        <select
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          aria-label="Vitesse"
          className="rounded-xl border border-mist bg-paper px-3 py-2 text-sm"
        >
          {[0.5, 1, 2, 4].map((s) => (
            <option key={s} value={s}>
              × {s}
            </option>
          ))}
        </select>
      </div>

      <AnimatePresence>
        {outcome && idx === last && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className={`mb-5 rounded-2xl px-5 py-3 text-sm font-medium text-white ${outcome.ok ? "bg-moss" : "bg-brick"}`}
          >
            {outcome.text}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <ol ref={listRef} className="max-h-[32rem] overflow-y-auto pr-2">
          {steps.map((step, i) => {
            const header =
              step.attempt !== null && step.attempt !== previousAttempt;
            previousAttempt = step.attempt;
            const failed =
              header &&
              steps.some(
                (s) =>
                  s.attempt === step.attempt && s.status === "inconsistent",
              );
            const done = i < idx;
            const active = i === idx;
            const bad =
              i <= idx &&
              ["rejected", "failed", "inconsistent"].includes(step.status);
            return (
              <li key={step.number}>
                {header && (
                  <p
                    className={`pt-4 text-xs font-semibold ${failed ? "text-accent" : "text-muted"}`}
                  >
                    Tentative {step.attempt} (ctr = {Number(step.attempt) - 1})
                    {failed ? " : échec, on recommence" : ""}
                  </p>
                )}
                <div className="relative pl-12" data-active={active}>
                  <span
                    className={`absolute left-[13px] top-0 h-full w-0.5 transition-colors duration-500 ${done ? "bg-moss" : "bg-mist"}`}
                  />
                  <motion.span
                    className={`absolute left-1 top-4 h-[18px] w-[18px] rounded-full border-2 ${
                      bad
                        ? "border-brick bg-brick"
                        : active
                          ? "border-accent bg-accent"
                          : done
                            ? "border-moss bg-moss"
                            : "border-stone bg-paper"
                    }`}
                    animate={{
                      scale: active ? 1.3 : 1,
                      boxShadow: active
                        ? "0 0 0 6px rgba(217,119,87,.22)"
                        : "0 0 0 0 rgba(0,0,0,0)",
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  />
                  <motion.button
                    onClick={() => go(i)}
                    animate={{ opacity: active ? 1 : done ? 0.9 : 0.45 }}
                    className={`my-1 w-full rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${
                      active
                        ? "border-accent bg-white shadow-card"
                        : "border-transparent"
                    }`}
                  >
                    {step.number}. {LABELS[step.name] ?? step.name}
                  </motion.button>
                </div>
              </li>
            );
          })}
        </ol>

        <aside
          className="rounded-2xl border border-mist bg-white p-6"
          aria-live="polite"
        >
          <AnimatePresence mode="wait">
            {current ? (
              <motion.div
                key={current.number}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
              >
                <h3 className="font-semibold">
                  {LABELS[current.name] ?? current.name}
                </h3>
                <div className="mt-2">
                  <Badge
                    tone={
                      (STATUS[current.status] ?? [current.status, "info"])[1]
                    }
                  >
                    {(STATUS[current.status] ?? [current.status])[0]}
                  </Badge>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {current.description}
                </p>
                {Object.keys(current.dimensions).length > 0 && (
                  <div className="mt-5 flex flex-wrap items-end gap-6">
                    {Object.entries(current.dimensions)
                      .filter(([, d]) => d.length)
                      .map(([name, d]) => (
                        <ShapeViz key={name} name={name} dims={d} />
                      ))}
                  </div>
                )}
                {Object.keys(current.data).length > 0 && (
                  <table className="mt-5 w-full text-xs">
                    <tbody>
                      {Object.entries(current.data).map(([key, value]) => (
                        <tr
                          key={key}
                          className="border-t border-mist align-top"
                        >
                          <td className="py-1.5 pr-3 font-mono text-muted">
                            {key}
                          </td>
                          <td className="py-1.5 break-all">
                            {typeof value === "number" ? (
                              <CountUp value={value} />
                            ) : (
                              fmt(value)
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </motion.div>
            ) : (
              <p key="empty" className="text-sm text-muted">
                Lance la lecture ou choisis une étape.
              </p>
            )}
          </AnimatePresence>
        </aside>
      </div>
    </div>
  );
}
