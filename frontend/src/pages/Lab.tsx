import { useState } from "react";
import { Workflow } from "../components/Workflow";
import { Button, Card, Field, inputClass } from "../components/ui";
import { api, errorText } from "../lib/api";
import type { TraceStep } from "../lib/types";

type Kind = "keygen" | "sign" | "verify";
interface Traced { steps: TraceStep[]; outcome: { ok: boolean; text: string } }
const TABS: [Kind, string][] = [["keygen", "Génération des clés"], ["sign", "Signature"], ["verify", "Vérification"]];

interface KeygenOut { sizes: Record<string, number>; timings_ms: Record<string, number>; trace: TraceStep[] }
interface SignOut { signature_bytes: number; elapsed_ms: number; trace: TraceStep[] }
interface VerifyOut { valid: boolean; elapsed_ms: number; tamper: string; trace: TraceStep[] }

export default function Lab() {
  const [message, setMessage] = useState("Bonjour MAYO1");
  const [tamper, setTamper] = useState<"none" | "message" | "signature">("none");
  const [tab, setTab] = useState<Kind>("keygen");
  const [traces, setTraces] = useState<Partial<Record<Kind, Traced>>>({});
  const [sizes, setSizes] = useState<[string, string][]>([]);
  const [hasKeys, setHasKeys] = useState(false);
  const [hasSig, setHasSig] = useState(false);
  const [busy, setBusy] = useState<Kind | null>(null);
  const [error, setError] = useState("");

  async function run(kind: Kind, job: () => Promise<void>) {
    setBusy(kind);
    setError("");
    try { await job(); } catch (e) { setError(errorText(e)); } finally { setBusy(null); }
  }
  const show = (kind: Kind, t: Traced) => { setTraces((p) => ({ ...p, [kind]: t })); setTab(kind); };

  const keygen = () => run("keygen", async () => {
    const r = await api<KeygenOut>("/api/keygen", { method: "POST" });
    setHasKeys(true); setHasSig(false); setTraces({});
    setSizes([
      ["Clé publique", `${r.sizes.compact_public_key} o`], ["Clé secrète", `${r.sizes.compact_secret_key} o`],
      ["Clé publique étendue", `${r.sizes.expanded_public_key.toLocaleString("fr-FR")} o`],
      ["Clé secrète étendue", `${r.sizes.expanded_secret_key.toLocaleString("fr-FR")} o`],
      ["Génération", `${r.timings_ms.keygen} ms`], ["Expansion", `${r.timings_ms.expansion} ms`],
    ]);
    show("keygen", { steps: r.trace, outcome: { ok: true, text: `Clés générées : ${r.sizes.compact_public_key} o (publique), ${r.sizes.compact_secret_key} o (secrète).` } });
  });
  const sign = () => run("sign", async () => {
    const r = await api<SignOut>("/api/sign", { method: "POST", body: { message } });
    setHasSig(true);
    show("sign", { steps: r.trace, outcome: { ok: true, text: `Signature produite : ${r.signature_bytes} octets en ${r.elapsed_ms} ms.` } });
  });
  const verify = () => run("verify", async () => {
    const r = await api<VerifyOut>("/api/verify", { method: "POST", body: { message, tamper } });
    const what = { none: "", message: " (message modifié)", signature: " (un bit inversé)" }[tamper];
    show("verify", { steps: r.trace, outcome: { ok: r.valid, text: `${r.valid ? "Signature acceptée" : "Signature rejetée"}${what}, vérifiée en ${r.elapsed_ms} ms.` } });
  });

  const current = traces[tab];
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Laboratoire de calcul</h1>
      <p className="mt-2 max-w-2xl text-muted">Génère des clés, signe un message et vérifie la signature. Chaque étape vient du vrai moteur Python.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[360px_1fr]">
        <div className="space-y-8">
          <Card title="Message et actions">
            <Field label="Message à signer"><textarea className={`${inputClass} min-h-[5rem]`} value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
            <div className="mt-5 flex flex-col gap-3">
              <Button loading={busy === "keygen"} onClick={() => void keygen()}>Générer les clés</Button>
              <Button loading={busy === "sign"} disabled={!hasKeys} onClick={() => void sign()}>Signer le message</Button>
              <Button loading={busy === "verify"} disabled={!hasSig} onClick={() => void verify()}>Vérifier la signature</Button>
            </div>
            <fieldset className="mt-6">
              <legend className="mb-2 text-sm font-medium">Que vérifier ?</legend>
              {([["none", "La signature telle quelle"], ["message", "Avec le message modifié"], ["signature", "Avec un bit de la signature inversé"]] as const).map(([v, l]) => (
                <label key={v} className="flex items-center gap-2 py-1 text-sm"><input type="radio" name="tamper" checked={tamper === v} onChange={() => setTamper(v)} />{l}</label>
              ))}
            </fieldset>
            {error && <p role="alert" className="mt-4 text-sm font-medium text-brick">{error}</p>}
          </Card>

          <Card title="Tailles et durées">
            {sizes.length === 0 ? <p className="text-sm text-muted">Génère les clés pour voir les tailles.</p> : (
              <dl className="grid grid-cols-2 gap-3">
                {sizes.map(([k, v]) => (
                  <div key={k} className="rounded border border-mist bg-paper p-3"><dt className="text-xs uppercase tracking-wide text-muted">{k}</dt><dd className="mt-1 font-mono text-lg font-medium">{v}</dd></div>
                ))}
              </dl>
            )}
          </Card>
        </div>

        <Card>
          <div className="mb-6 flex flex-wrap gap-2" role="tablist">
            {TABS.map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${tab === k ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"}`}>{l}</button>
            ))}
          </div>
          {current ? <Workflow steps={current.steps} outcome={current.outcome} />
            : <p className="text-sm text-muted">Aucun workflow pour l'instant. Génère les clés, signe un message ou vérifie une signature pour afficher ses étapes.</p>}
        </Card>
      </div>
    </div>
  );
}
