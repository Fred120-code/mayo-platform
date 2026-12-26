import { useEffect, useRef, useState } from "react";

/** Keep a WebSocket open (with reconnection) and forward JSON events. */
export function useSocket(path: string | null, onEvent: (event: Record<string, unknown>) => void): boolean {
  const [open, setOpen] = useState(false);
  const handler = useRef(onEvent);
  handler.current = onEvent;

  useEffect(() => {
    if (!path) return;
    let ws: WebSocket | null = null;
    let retry: number | undefined;
    let ping: number | undefined;
    let closed = false;
    let attempt = 0;

    const connect = () => {
      const scheme = location.protocol === "https:" ? "wss" : "ws";
      ws = new WebSocket(`${scheme}://${location.host}${path}`);
      ws.onopen = () => {
        attempt = 0;
        setOpen(true);
        ping = window.setInterval(() => ws?.readyState === WebSocket.OPEN && ws.send("ping"), 25000);
      };
      ws.onmessage = (message) => {
        try { handler.current(JSON.parse(message.data)); } catch { /* ignore malformed frames */ }
      };
      ws.onclose = () => {
        setOpen(false);
        window.clearInterval(ping);
        if (!closed) {
          attempt += 1;
          retry = window.setTimeout(connect, Math.min(5000, 500 * attempt));
        }
      };
    };
    connect();
    return () => {
      closed = true;
      window.clearTimeout(retry);
      window.clearInterval(ping);
      ws?.close();
    };
  }, [path]);

  return open;
}
