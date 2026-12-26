export type Role = "alice" | "bob";
export type Verdict = "authentic" | "invalid" | "unknown_key" | "unsigned" | "replay" | "unconfirmed";

export interface TraceStep {
  number: number;
  name: string;
  description: string;
  data: Record<string, unknown>;
  dimensions: Record<string, number[]>;
  status: string;
  attempt: number | null;
}

export interface Verification {
  seq: number;
  verdict: Verdict;
  label: string;
  valid: boolean;
  fingerprint: string | null;
  trusted_fingerprint: string | null;
}
export interface VerifyResult extends Verification { trace: TraceStep[] }

export interface Participant { role: Role; name: string; online: boolean; fingerprint: string | null }

export interface InboxMessage {
  seq: number; id: string; sender: string; recipient: string;
  kind: "text" | "file"; name: string; mime: string; ts: number;
  signature_hex: string | null; public_key_hex: string | null;
  content_b64: string; text: string | null; verification: Verification | null;
}
export interface OutboxMessage {
  seq: number; kind: "text" | "file"; name: string; recipient: string;
  text: string | null; size: number; ts: number;
  status: "in_transit" | "delivered" | "dropped"; verification: Verification | null;
}
export interface RoomState {
  code: string;
  you: { role: Role; name: string; fingerprint: string | null };
  participants: Participant[];
  inbox: InboxMessage[];
  outbox: OutboxMessage[];
}
export interface Session { code: string; token: string; role: Role; name: string }

export interface AdminMessage {
  seq: number; id: string; sender: string; recipient: string;
  kind: "text" | "file"; name: string; mime: string; ts: number;
  signature_hex: string | null; public_key_hex: string | null;
  content_b64: string; text: string | null;
  status: "held" | "delivered" | "dropped"; origin: "participant" | "admin";
  history: string[]; replay: boolean; verifications: Record<string, Verification>;
}
export interface RoomSummary {
  code: string; intercept: boolean; idle_seconds: number;
  participants: Participant[]; messages: number; held: number;
}
export interface RoomDetail extends RoomSummary { envelopes: AdminMessage[] }
