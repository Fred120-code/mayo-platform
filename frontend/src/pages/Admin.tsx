import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Dot, Field, inputClass, verdictTitle, verdictTone } from "../components/ui";
import { api, ApiError, errorText } from "../lib/api";
import { MAX_FILE, dataUrl, fileToB64, isImage } from "../lib/files";
import { getAdminToken, setAdminToken } from "../lib/storage";
import type { AdminMessage, RoomDetail, RoomSummary } from "../lib/types";
import { useSocket } from "../lib/useSocket";

const OPS = [
  ["flip_content_bit", "Inverser un bit du contenu"],
  ["replace_text", "Remplacer le texte"],
  ["replace_file", "Remplacer le fichier"],
  ["flip_signature_bit", "Inverser un bit de la signature"],
  ["swap_public_key", "Remplacer la clé publique par la mienne"],
  ["resign_with_admin_key", "Re-signer avec ma clé (usurpation)"],
] as const;
const MODES = [
  ["unsigned", "Sans signature"],
  ["admin_key", "Signé avec ma clé"],
  ["forged_sig", "Réutiliser la signature de l'expéditeur affiché"],
] as const;
const who = (r: string) => (r === "alice" ? "Alice" : r === "bob" ? "Bob" : "Oscar");

function Login({ onToken }: { onToken: (t: string) => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Card title="Oscar · Accès attaquant" className="mx-auto mt-10 max-w-md">
      <form onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try { onToken((await api<{ token: string }>("/api/admin/login", { method: "POST", body: { password } })).token); }
        catch (err) { setError(errorText(err)); } finally { setBusy(false); }
      }}>
        <Field label="Mot de passe"><input type="password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></Field>
        {error && <p role="alert" className="mt-4 text-sm font-medium text-brick">{error}</p>}
        <Button type="submit" className="mt-6 w-full" loading={busy} disabled={!password}>Se connecter</Button>
      </form>
    </Card>
  );
}

export default function Admin() {
  const [token, setToken] = useState<string | null>(getAdminToken());
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [adminFp, setAdminFp] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<RoomDetail | null>(null);

  const logout = useCallback(() => { setAdminToken(null); setToken(null); }, []);
  const guard = useCallback((e: unknown) => { if (e instanceof ApiError && e.status === 401) logout(); }, [logout]);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      const o = await api<{ rooms: RoomSummary[]; admin_fingerprint: string | null }>("/api/admin/rooms", { token });
      setRooms(o.rooms);
      setAdminFp(o.admin_fingerprint);
      if (selected) setDetail(o.rooms.some((r) => r.code === selected) ? await api<RoomDetail>(`/api/admin/rooms/${selected}`, { token }) : null);
    } catch (e) { guard(e); }
  }, [token, selected, guard]);

  useSocket(token ? `/ws/admin?token=${token}` : null, () => void refresh());
  useEffect(() => { void refresh(); }, [refresh]);

  if (!token) return <Login onToken={(t) => { setAdminToken(t); setToken(t); }} />;

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Oscar · Attaquant au milieu du canal</h1>
          <p className="mt-1 text-sm text-muted">
            Tu interceptes les échanges entre Alice et Bob. {adminFp ? <>Ton empreinte : <span className="font-mono">{adminFp}</span></> : "Tes clés seront créées à ta première signature."}
          </p>
        </div>
        <Button variant="ghost" onClick={logout}>Se déconnecter</Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
        <Card title="Salles actives">
          {rooms.length === 0 && <p className="text-sm text-muted">Aucune salle pour l'instant.</p>}
          <ul className="space-y-3">
            {rooms.map((r) => (
              <li key={r.code}>
                <button onClick={() => setSelected(r.code)}
                  className={`w-full rounded border p-3 text-left transition ${selected === r.code ? "border-accent bg-accent/5" : "border-mist hover:border-stone"}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-medium">{r.code}</span>
                    {r.intercept && <Badge tone="warn">interception</Badge>}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
                    {r.participants.map((p) => <span key={p.role} className="inline-flex items-center gap-1.5"><Dot on={p.online} />{p.name}</span>)}
                  </div>
                  <p className="mt-2 text-xs text-muted">{r.messages} message(s){r.held ? ` · ${r.held} retenu(s)` : ""}</p>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        {detail ? <RoomPanel key={detail.code} detail={detail} token={token} onChange={refresh} onError={guard} />
          : <Card><p className="text-sm text-muted">Choisis une salle pour voir son trafic en direct.</p></Card>}
      </div>
    </div>
  );
}

function RoomPanel({ detail, token, onChange, onError }: {
  detail: RoomDetail; token: string; onChange: () => Promise<void>; onError: (e: unknown) => void;
}) {
  const [error, setError] = useState("");
  const call = async (path: string, body?: unknown) => {
    setError("");
    try { await api(`/api/admin/rooms/${detail.code}/${path}`, { method: "POST", token, body: body ?? {} }); await onChange(); }
    catch (e) { setError(errorText(e)); onError(e); }
  };
  const delivered = detail.envelopes.filter((m) => m.status === "delivered" && m.origin === "participant");

  return (
    <div className="space-y-8">
      <Card title={`Salle ${detail.code}`} aside={
        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
          Interception
          <button role="switch" aria-checked={detail.intercept} aria-label="Interception" onClick={() => void call("intercept", { enabled: !detail.intercept })}
            className={`relative h-7 w-12 rounded-full transition ${detail.intercept ? "bg-warn" : "bg-stone"}`}>
            <motion.span layout className="absolute top-1 h-5 w-5 rounded-full bg-white" style={{ left: detail.intercept ? 24 : 4 }} />
          </button>
        </label>
      }>
        <p className="text-sm text-muted">
          {detail.intercept ? "Les messages sont retenus ici jusqu'à ce que tu les libères, modifiés ou non." : "Les messages arrivent directement ; tu les vois en lecture seule."}
        </p>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-brick">{error}</p>}
      </Card>

      <Card title="Flux en transit">
        {detail.envelopes.length === 0 && <p className="text-sm text-muted">Aucun message pour l'instant.</p>}
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {[...detail.envelopes].reverse().map((m) => (
              <motion.div key={m.seq} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <MessageRow m={m} call={call} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </Card>

      <Injection detail={detail} delivered={delivered} call={call} />
    </div>
  );
}

function MessageRow({ m, call }: { m: AdminMessage; call: (path: string, body?: unknown) => Promise<void> }) {
  const [op, setOp] = useState<(typeof OPS)[number][0]>("flip_content_bit");
  const [text, setText] = useState("");
  const [file, setFile] = useState<{ b64: string; name: string } | null>(null);
  const tone = m.status === "held" ? "warn" : m.status === "dropped" ? "ko" : "ok";
  const base = `messages/${m.seq}`;

  return (
    <div className={`rounded border p-4 ${m.status === "held" ? "border-warn border-l-4 bg-warn/5" : "border-mist"}`}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">n°{m.seq}</span>
        <span>{who(m.sender)} → {who(m.recipient)}</span>
        <Badge tone={tone}>{m.status === "held" ? "Retenu" : m.status === "dropped" ? "Bloqué" : "Livré"}</Badge>
        {m.origin === "admin" && <Badge tone="info">Injecté par Oscar</Badge>}
        {m.replay && <Badge tone="warn">Rejeu</Badge>}
        {!m.signature_hex && <Badge tone="ko">Non signé</Badge>}
      </div>

      <div className="mt-3 rounded-xl bg-paper p-4 text-sm">
        {m.kind === "text" ? <p className="whitespace-pre-wrap">{m.text}</p> : (
          <div>
            {isImage(m.mime) && <img src={dataUrl(m.mime, m.content_b64)} alt={m.name} className="mb-2 max-h-40 rounded-lg border border-mist" />}
            <p className="font-mono font-medium">{m.name}</p>
          </div>
        )}
      </div>

      {m.history.length > 0 && (
        <ul className="mt-3 list-disc pl-5 text-xs text-muted">{m.history.map((h, i) => <li key={i}>{h}</li>)}</ul>
      )}
      {Object.entries(m.verifications).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.entries(m.verifications).map(([role, v]) => (
            <Badge key={role} tone={verdictTone(v.verdict)}>{who(role)} a vérifié : {verdictTitle(v.verdict)}</Badge>
          ))}
        </div>
      )}

      {m.status === "held" && (
        <div className="mt-5 space-y-3 border-t border-mist pt-4">
          <div className="flex flex-wrap items-end gap-3">
            <select value={op} onChange={(e) => setOp(e.target.value as typeof op)} aria-label="Modification" className="rounded-xl border border-mist bg-white px-3 py-2 text-sm">
              {OPS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <Button variant="ghost" className="!px-4 !py-2" onClick={() => void call(`${base}/modify`, { op, text, file_b64: file?.b64 ?? "", filename: file?.name ?? "" })}>Appliquer</Button>
          </div>
          {op === "replace_text" && <textarea className={inputClass} placeholder="Nouveau texte" value={text} onChange={(e) => setText(e.target.value)} aria-label="Nouveau texte" />}
          {op === "replace_file" && (
            <input type="file" aria-label="Nouveau fichier" className="text-sm" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f && f.size <= MAX_FILE) setFile({ b64: await fileToB64(f), name: f.name });
            }} />
          )}
          <div className="flex gap-3">
            <Button className="!px-5 !py-2" onClick={() => void call(`${base}/release`)}>Libérer vers {who(m.recipient)}</Button>
            <Button variant="danger" className="!px-5 !py-2" onClick={() => void call(`${base}/drop`)}>Bloquer</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Injection({ detail, delivered, call }: {
  detail: RoomDetail; delivered: AdminMessage[]; call: (path: string, body?: unknown) => Promise<void>;
}) {
  const [to, setTo] = useState<"alice" | "bob">("bob");
  const [claim, setClaim] = useState<"alice" | "bob" | "admin">("alice");
  const [mode, setMode] = useState<(typeof MODES)[number][0]>("unsigned");
  const [text, setText] = useState("");
  const [replay, setReplay] = useState<number | "">("");
  const names = (r: string) => detail.participants.find((p) => p.role === r)?.name ?? who(r);

  return (
    <Card title="Injecter un message">
      <p className="mb-5 text-sm text-muted">Écris à l'un des participants, avec ou sans signature, en te faisant passer pour l'autre.</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Destinataire"><select className={inputClass} value={to} onChange={(e) => setTo(e.target.value as "alice" | "bob")} aria-label="Destinataire">
          <option value="alice">{names("alice")}</option><option value="bob">{names("bob")}</option></select></Field>
        <Field label="Expéditeur affiché"><select className={inputClass} value={claim} onChange={(e) => setClaim(e.target.value as typeof claim)} aria-label="Expéditeur affiché">
          <option value="alice">{names("alice")}</option><option value="bob">{names("bob")}</option><option value="admin">Administrateur</option></select></Field>
        <Field label="Signature"><select className={inputClass} value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="Mode de signature">
          {MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      </div>
      <div className="mt-4"><Field label="Texte"><textarea className={inputClass} value={text} onChange={(e) => setText(e.target.value)} placeholder="Envoie-moi 50 EUR" aria-label="Texte injecté" /></Field></div>
      <Button className="mt-5" disabled={!text.trim()} onClick={() => { void call("inject", { to, claim_from: claim, mode, kind: "text", text }); setText(""); }}>Injecter</Button>

      {delivered.length > 0 && (
        <div className="mt-8 border-t border-mist pt-6">
          <h3 className="mb-3 text-sm font-semibold">Rejouer un ancien message</h3>
          <div className="flex flex-wrap items-center gap-3">
            <select className="rounded-xl border border-mist bg-white px-3 py-2 text-sm" value={replay} aria-label="Message à rejouer" onChange={(e) => setReplay(e.target.value === "" ? "" : Number(e.target.value))}>
              <option value="">Choisir un message livré…</option>
              {delivered.map((m) => <option key={m.seq} value={m.seq}>n°{m.seq} · {who(m.sender)} · {m.kind === "text" ? (m.text ?? "").slice(0, 30) : m.name}</option>)}
            </select>
            <Button variant="ghost" className="!px-4 !py-2" disabled={replay === ""} onClick={() => void call("inject", { to: "bob", mode: "replay", replay_seq: replay })}>Rejouer</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
