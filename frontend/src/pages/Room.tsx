import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Modal, Badge, Button, Card, CopyChip, Dot, Field, VerdictBanner, inputClass, verdictTitle, verdictTone } from "../components/ui";
import { Workflow } from "../components/Workflow";
import { api, ApiError, errorText } from "../lib/api";
import { MAX_FILE, dataUrl, fileToB64, formatBytes, isImage } from "../lib/files";
import { dropSession, getSession, getTrust, saveSession, setTrust } from "../lib/storage";
import type { InboxMessage, OutboxMessage, RoomState, Session, Verification, VerifyResult } from "../lib/types";
import { useSocket } from "../lib/useSocket";

type Item =
  | { dir: "in"; seq: number; ts: number; msg: InboxMessage }
  | { dir: "out"; seq: number; ts: number; msg: OutboxMessage };

const statusUi = { in_transit: ["En transit", "info"], delivered: ["Livré", "ok"], dropped: ["Jamais arrivé", "ko"] } as const;

function JoinPrompt({ code, onJoined }: { code: string; onJoined: (s: Session) => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <Card title={`Rejoindre la salle ${code}`} className="mx-auto mt-10 max-w-md">
      <Field label="Ton nom"><input className={inputClass} value={name} maxLength={30} placeholder="Bob" onChange={(e) => setName(e.target.value)} /></Field>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-brick">{error}</p>}
      <Button className="mt-6 w-full" loading={busy} onClick={async () => {
        setBusy(true);
        try {
          const s = await api<Session>(`/api/rooms/${code}/join`, { method: "POST", body: { name } });
          saveSession(s);
          onJoined(s);
        } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
      }}>Rejoindre</Button>
    </Card>
  );
}

export default function Room() {
  const { code = "" } = useParams();
  const [session, setSession] = useState<Session | null>(() => getSession(code));
  if (!session) return <JoinPrompt code={code.toUpperCase()} onJoined={setSession} />;
  return <RoomView key={session.code} session={session} />;
}

function RoomView({ session }: { session: Session }) {
  const { code, token } = session;
  const [state, setState] = useState<RoomState | null>(null);
  const [fatal, setFatal] = useState("");
  const [trust, setTrustValue] = useState(getTrust(code));
  const [results, setResults] = useState<Record<number, VerifyResult>>({});
  const [flow, setFlow] = useState<VerifyResult | null>(null);
  const [verifying, setVerifying] = useState<number | null>(null);
  const [keysBusy, setKeysBusy] = useState(false);
  const [mode, setMode] = useState<"text" | "file">("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState<{ b64: string; name: string; mime: string; size: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      setState(await api<RoomState>(`/api/rooms/${code}/state`, { token }));
    } catch (e) {
      if (e instanceof ApiError && [401, 404].includes(e.status)) { dropSession(code); setFatal(errorText(e)); }
    }
  }, [code, token]);

  const online = useSocket(`/ws/rooms/${code}?token=${token}`, () => void refresh());
  useEffect(() => { void refresh(); }, [refresh, online]);

  const items = useMemo<Item[]>(() => {
    if (!state) return [];
    return [
      ...state.inbox.map((msg): Item => ({ dir: "in", seq: msg.seq, ts: msg.ts, msg })),
      ...state.outbox.map((msg): Item => ({ dir: "out", seq: msg.seq, ts: msg.ts, msg })),
    ].sort((a, b) => a.seq - b.seq);
  }, [state]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [items.length]);

  if (fatal) {
    return (
      <Card title="Salle indisponible" className="mx-auto mt-10 max-w-md">
        <p className="text-sm text-muted">{fatal}</p>
        <Link to="/" className="mt-5 inline-block text-sm font-medium text-accent">Retour à l'accueil</Link>
      </Card>
    );
  }
  if (!state) return <p className="mt-10 text-sm text-muted">Connexion à la salle…</p>;

  const me = state.you;
  const peer = state.participants.find((p) => p.role !== me.role);
  const nameOf = (role: string) =>
    role === "admin" ? "Oscar" : state.participants.find((p) => p.role === role)?.name ?? (role === "alice" ? "Alice" : "Bob");

  async function genKeys() {
    setKeysBusy(true);
    setError("");
    try { await api(`/api/rooms/${code}/keys`, { method: "POST", token }); await refresh(); }
    catch (e) { setError(errorText(e)); } finally { setKeysBusy(false); }
  }

  async function send() {
    setSending(true);
    setError("");
    try {
      await api(`/api/rooms/${code}/messages`, {
        method: "POST", token,
        body: mode === "text" ? { kind: "text", text } : { kind: "file", file_b64: file?.b64, filename: file?.name, mime: file?.mime },
      });
      setText("");
      setFile(null);
      await refresh();
    } catch (e) { setError(errorText(e)); } finally { setSending(false); }
  }

  async function verify(seq: number) {
    setVerifying(seq);
    setError("");
    try {
      const result = await api<VerifyResult>(`/api/rooms/${code}/messages/${seq}/verify`, {
        method: "POST", token, body: { trusted_fingerprint: trust },
      });
      setResults((r) => ({ ...r, [seq]: result }));
      await refresh();
    } catch (e) { setError(errorText(e)); } finally { setVerifying(null); }
  }

  async function pick(files: FileList | null) {
    const chosen = files?.[0];
    if (!chosen) return;
    if (chosen.size > MAX_FILE) { setError("Fichier trop volumineux (3 Mo maximum)."); return; }
    setError("");
    setFile({ b64: await fileToB64(chosen), name: chosen.name, mime: chosen.type || "application/octet-stream", size: chosen.size });
  }

  const canSend = !!me.fingerprint && !!peer && (mode === "text" ? text.trim().length > 0 : !!file);

  return (
    <div>
      <div className="mb-6 rounded border border-l-4 border-mist border-l-warn bg-warn/5 px-4 py-2.5 text-sm text-ink">
        Oscar, l'attaquant, peut intercepter, modifier ou injecter des messages dans cette salle (simulation pédagogique).
      </div>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Code de la salle</p>
          <div className="mt-1 flex items-center gap-3">
            <CopyChip value={code} />
            <span className="text-sm text-muted">{online ? "connecté" : "reconnexion…"}</span>
          </div>
        </div>
        <div className="flex gap-3">
          {state.participants.map((p) => (
            <div key={p.role} className="flex items-center gap-2 rounded-xl border border-mist bg-white px-4 py-2 text-sm">
              <Dot on={p.online} />
              <span className="font-medium">{p.name}</span>
              <span className="text-xs text-muted">{p.role === me.role ? "toi" : p.role === "alice" ? "expéditeur" : "destinataire"}</span>
            </div>
          ))}
          {!peer && <div className="rounded-xl border border-dashed border-stone px-4 py-2 text-sm text-muted">En attente de l'autre participant…</div>}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
        <div className="space-y-8">
          <Card title="Mes clés">
            {me.fingerprint ? (
              <div className="space-y-3">
                <Badge tone="ok">Clés prêtes</Badge>
                <p className="text-sm text-muted">Mon empreinte : lis-la à voix haute à l'autre participant.</p>
                <CopyChip value={me.fingerprint} />
              </div>
            ) : (
              <>
                <p className="mb-4 text-sm text-muted">Chaque participant a sa propre paire de clés MAYO1.</p>
                <Button className="w-full" loading={keysBusy} onClick={() => void genKeys()}>
                  {keysBusy ? "Génération…" : "Générer mes clés"}
                </Button>
              </>
            )}
          </Card>

          <Card title="Empreinte de confiance">
            <Field label={`Empreinte de ${peer?.name ?? "l'autre participant"}`} hint="Reçue par un autre canal (voix, téléphone). Sert à confirmer l'expéditeur lors de la vérification.">
              <input
                className={`${inputClass} font-mono`} value={trust} placeholder="XXXX-XXXX-XXXX-XXXX" maxLength={19}
                onChange={(e) => { const v = e.target.value.toUpperCase(); setTrustValue(v); setTrust(code, v); }}
              />
            </Field>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Conversation">
            <div className="max-h-[30rem] min-h-[10rem] space-y-4 overflow-y-auto pr-1">
              {items.length === 0 && <p className="text-sm text-muted">Aucun message pour l'instant.</p>}
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.div
                    key={`${item.dir}-${item.seq}`} layout
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    transition={{ duration: 0.15 }}
                    className={item.dir === "out" ? "ml-auto max-w-[85%]" : "mr-auto max-w-[85%]"}
                  >
                    {item.dir === "out"
                      ? <SentCard msg={item.msg} nameOf={nameOf} />
                      : <ReceivedCard
                          msg={item.msg} nameOf={nameOf} result={results[item.msg.seq]} busy={verifying === item.msg.seq}
                          onVerify={() => void verify(item.msg.seq)} onFlow={() => setFlow(results[item.msg.seq] ?? null)}
                        />}
                  </motion.div>
                ))}
              </AnimatePresence>
              <div ref={endRef} />
            </div>
          </Card>

          <Card title={`Envoyer à ${peer?.name ?? "l'autre participant"}`}>
            <div className="mb-4 flex gap-2">
              {(["text", "file"] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)}
                  className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${mode === m ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"}`}>
                  {m === "text" ? "Message" : "Fichier ou image"}
                </button>
              ))}
            </div>
            {mode === "text" ? (
              <textarea className={`${inputClass} min-h-[6rem]`} placeholder="Ton message…" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" />
            ) : (
              <div>
                <input type="file" aria-label="Fichier à envoyer" onChange={(e) => void pick(e.target.files)} className="text-sm" />
                {file && (
                  <div className="mt-4 flex items-center gap-4">
                    {isImage(file.mime) && <img src={dataUrl(file.mime, file.b64)} alt="Aperçu" className="h-24 rounded-xl border border-mist" />}
                    <p className="text-sm">{file.name} · {formatBytes(file.size)}</p>
                  </div>
                )}
              </div>
            )}
            {!me.fingerprint && <p className="mt-3 text-sm text-muted">Génère d'abord tes clés pour pouvoir signer.</p>}
            {!peer && <p className="mt-3 text-sm text-muted">Attends que l'autre participant rejoigne la salle.</p>}
            {error && <p role="alert" className="mt-3 text-sm font-medium text-brick">{error}</p>}
            <div className="mt-5 flex items-center gap-4">
              <Button loading={sending} disabled={!canSend} onClick={() => void send()}>{sending ? "Signature MAYO en cours…" : "Signer et envoyer"}</Button>
              {sending && (
                <div className="h-1.5 w-40 overflow-hidden rounded-full bg-mist" aria-hidden>
                  <motion.div className="h-full w-1/3 rounded-full bg-accent" animate={{ x: ["-100%", "300%"] }} transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }} />
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      <AnimatePresence>
        {flow && (
          <Modal title="Workflow de la vérification" onClose={() => setFlow(null)}>
            <Workflow steps={flow.trace} outcome={{ ok: flow.valid, text: flow.label }} />
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

function VerificationChip({ v, who }: { v: Verification; who?: string }) {
  return <Badge tone={verdictTone(v.verdict)}>{who ? `${who} : ` : ""}{verdictTitle(v.verdict)}</Badge>;
}

function SentCard({ msg, nameOf }: { msg: OutboxMessage; nameOf: (r: string) => string }) {
  const [label, tone] = statusUi[msg.status];
  return (
    <div className="rounded border border-mist border-l-4 border-l-accent bg-paper p-4">
      <p className="mb-2 text-xs text-muted">Envoyé à {nameOf(msg.recipient)}</p>
      {msg.kind === "text" ? <p className="whitespace-pre-wrap text-sm">{msg.text}</p>
        : <p className="text-sm font-medium"><span className="text-muted">Fichier :</span> <span className="font-mono">{msg.name}</span> · {formatBytes(msg.size)}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone={tone}>{label}</Badge>
        {msg.verification && <VerificationChip v={msg.verification} who={nameOf(msg.recipient)} />}
      </div>
    </div>
  );
}

function ReceivedCard({ msg, nameOf, result, busy, onVerify, onFlow }: {
  msg: InboxMessage; nameOf: (r: string) => string; result?: VerifyResult; busy: boolean; onVerify: () => void; onFlow: () => void;
}) {
  const shown = result ?? msg.verification;
  return (
    <div className="rounded border border-mist bg-white p-4">
      <p className="mb-2 text-xs text-muted">De {nameOf(msg.sender)} · {msg.signature_hex ? `signature de ${msg.signature_hex.length / 2} o` : "sans signature"}</p>
      {msg.kind === "text" ? <p className="whitespace-pre-wrap text-sm">{msg.text}</p> : (
        <div>
          {isImage(msg.mime) && <img src={dataUrl(msg.mime, msg.content_b64)} alt={`Image reçue : ${msg.name}`} className="mb-3 max-h-56 rounded-xl border border-mist" />}
          <a href={dataUrl(msg.mime, msg.content_b64)} download={msg.name} className="font-mono text-sm text-accent underline underline-offset-2">{msg.name}</a>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant={shown ? "ghost" : "primary"} className="!px-4 !py-2" loading={busy} onClick={onVerify}>
          {shown ? "Revérifier" : "Vérifier l'authenticité"}
        </Button>
        {result && <Button variant="ghost" className="!px-4 !py-2" onClick={onFlow}>Voir le workflow</Button>}
      </div>
      {shown && <div className="mt-4"><VerdictBanner verdict={shown.verdict} label={shown.label} /></div>}
    </div>
  );
}
