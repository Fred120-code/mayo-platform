import { motion } from "framer-motion";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Card, Field, inputClass } from "../components/ui";
import { api, errorText } from "../lib/api";
import { listSessions, saveSession } from "../lib/storage";
import type { Session } from "../lib/types";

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
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="py-10">
        <h1 className="max-w-3xl text-5xl font-semibold leading-tight tracking-tight">
          Signer, envoyer, <span className="text-accent">vérifier</span>.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">
          Deux personnes, deux ordinateurs, un code de salle. L'une envoie un message ou un fichier signé avec MAYO1,
          l'autre vérifie son authenticité et son intégrité, pendant qu'un administrateur peut intercepter le trafic.
        </p>
      </motion.div>

      <div className="grid gap-8 md:grid-cols-2">
        <Card title="Créer une salle">
          <p className="mb-5 text-sm text-muted">Tu seras Alice, l'expéditeur. Tu obtiens un code à donner à l'autre personne.</p>
          <Field label="Ton nom">
            <input className={inputClass} value={name} maxLength={30} placeholder="Alice" onChange={(e) => setName(e.target.value)} />
          </Field>
          <Button className="mt-6 w-full" loading={busy === "create"} onClick={() => void enter("create")}>Créer la salle</Button>
        </Card>

        <Card title="Rejoindre une salle">
          <p className="mb-5 text-sm text-muted">Tu seras Bob, le destinataire. Saisis le code reçu d'Alice.</p>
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

      {error && <p role="alert" className="mt-6 rounded-2xl bg-brick/10 px-5 py-3 text-sm font-medium text-brick">{error}</p>}

      {recent.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-3 text-sm font-semibold text-muted">Salles récentes sur cet appareil</h2>
          <div className="flex flex-wrap gap-3">
            {recent.map((s) => (
              <Link key={s.code} to={`/room/${s.code}`} className="rounded-xl border border-mist bg-white px-4 py-2 text-sm hover:border-stone">
                <span className="font-mono">{s.code}</span> · {s.name} ({s.role === "alice" ? "Alice" : "Bob"})
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
