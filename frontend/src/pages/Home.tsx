import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Card, Field, inputClass } from "../components/ui";
import { api, errorText } from "../lib/api";
import { listSessions, saveSession } from "../lib/storage";
import type { Session } from "../lib/types";

const PARAMS: [string, string, string][] = [
  ["q", "16", "taille du corps fini"],
  ["n", "66", "nombre de variables"],
  ["m", "64", "nombre d'équations"],
  ["o", "8", "dimension de l'huile"],
  ["k", "9", "copies (whipping)"],
  ["sig", "454 o", "taille de signature*"],
  ["pk", "1420 o", "clé publique compacte*"],
];

export default function Home() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [joinName, setJoinName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [error, setError] = useState("");
  const recent = listSessions();

  async function enter(kind: "create" | "join") {
    setBusy(kind);
    setError("");
    try {
      const session =
        kind === "create"
          ? await api<Session>("/api/rooms", { method: "POST", body: { name } })
          : await api<Session>(`/api/rooms/${encodeURIComponent(code.trim())}/join`, { method: "POST", body: { name: joinName } });
      saveSession(session);
      navigate(`/room/${session.code}`);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <section className="grid gap-10 border-b border-mist pb-10 lg:grid-cols-[1fr_320px]">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-muted">Signature post-quantique · Simulation</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Échange de messages signés avec MAYO1</h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted">
            Deux participants rejoignent une salle à l'aide d'un code. L'expéditeur signe un message ou un fichier avec MAYO1,
            le destinataire en vérifie l'authenticité et l'intégrité. Un administrateur peut intercepter, modifier ou rejouer
            le trafic afin d'observer le comportement de la vérification.
          </p>
        </div>
        <table className="w-full self-start text-sm">
          <caption className="mb-2 text-left text-xs font-medium uppercase tracking-wide text-muted">Paramètres MAYO1</caption>
          <tbody className="font-mono">
            {PARAMS.map(([k, v, d]) => (
              <tr key={k} className="border-t border-mist">
                <td className="py-1.5 pr-3 font-medium">{k}</td>
                <td className="py-1.5 pr-3 text-right">{v}</td>
                <td className="py-1.5 font-sans text-xs text-muted">{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card title="Créer une salle">
          <p className="mb-4 text-sm text-muted">Tu seras Alice, l'expéditeur. Tu obtiens un code à donner à l'autre personne.</p>
          <Field label="Ton nom">
            <input className={inputClass} value={name} maxLength={30} placeholder="Alice" onChange={(e) => setName(e.target.value)} />
          </Field>
          <Button className="mt-6 w-full" loading={busy === "create"} onClick={() => void enter("create")}>Créer la salle</Button>
        </Card>

        <Card title="Rejoindre une salle">
          <p className="mb-4 text-sm text-muted">Tu seras Bob, le destinataire. Saisis le code reçu d'Alice.</p>
          <div className="space-y-4">
            <Field label="Code de la salle">
              <input
                className={`${inputClass} font-mono uppercase tracking-widest`} value={code} maxLength={7} placeholder="K7M-4QX"
                aria-label="Code de la salle" onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            </Field>
            <Field label="Ton nom">
              <input className={inputClass} value={joinName} maxLength={30} placeholder="Bob" onChange={(e) => setJoinName(e.target.value)} />
            </Field>
          </div>
          <Button className="mt-6 w-full" variant="accent" loading={busy === "join"} disabled={code.trim().length < 6} onClick={() => void enter("join")}>
            Rejoindre
          </Button>
        </Card>
      </div>

      {error && <p role="alert" className="mt-6 rounded border border-l-4 border-mist border-l-brick bg-brick/5 px-4 py-3 text-sm text-brick">{error}</p>}

      {recent.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">Salles récentes sur cet appareil</h2>
          <div className="flex flex-wrap gap-3">
            {recent.map((s) => (
              <Link key={s.code} to={`/room/${s.code}`} className="rounded border border-mist bg-white px-3 py-1.5 text-sm hover:border-accent">
                <span className="font-mono">{s.code}</span> · {s.name} ({s.role === "alice" ? "Alice" : "Bob"})
              </Link>
            ))}
          </div>
        </section>
      )}

      <p className="mt-10 text-xs text-muted">* Valeurs de la spécification MAYO (round 2) pour le jeu de paramètres MAYO1.</p>
    </div>
  );
}
