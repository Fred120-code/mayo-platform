import type { Session } from "./types";

const SESSIONS = "mayo.sessions";
const read = (): Record<string, Session> => {
  try { return JSON.parse(localStorage.getItem(SESSIONS) ?? "{}"); } catch { return {}; }
};

export const getSession = (code: string): Session | null => read()[code.toUpperCase()] ?? null;
export const listSessions = (): Session[] => Object.values(read());
export function saveSession(session: Session): void {
  localStorage.setItem(SESSIONS, JSON.stringify({ ...read(), [session.code.toUpperCase()]: session }));
}
export function dropSession(code: string): void {
  const all = read();
  delete all[code.toUpperCase()];
  localStorage.setItem(SESSIONS, JSON.stringify(all));
}

export const getTrust = (code: string): string => localStorage.getItem(`mayo.trust.${code}`) ?? "";
export const setTrust = (code: string, value: string): void => localStorage.setItem(`mayo.trust.${code}`, value);

export const getAdminToken = (): string | null => sessionStorage.getItem("mayo.admin");
export const setAdminToken = (token: string | null): void =>
  token ? sessionStorage.setItem("mayo.admin", token) : sessionStorage.removeItem("mayo.admin");
