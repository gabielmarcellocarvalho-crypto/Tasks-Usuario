import { useCallback, useEffect, useRef, useState } from "react";

export type SaveStatus = "saved" | "saving" | "error" | "conflict";

const DELAY = 800;
// Browsers refuse a keepalive request with a larger body.
const KEEPALIVE_LIMIT = 60_000;

/**
 * Saves `data` (a JSON string) a moment after it changes, one request at a time.
 * `content` is the part that counts as an edit: measured sizes are saved along
 * but only opening a board must not mark it as changed.
 */
export function useAutosave(
  boardId: string,
  initialVersion: number,
  data: string,
  content: string,
) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const latest = useRef({ data, content });
  const saved = useRef(content);
  const version = useRef(initialVersion);
  const busy = useRef(false);
  const blocked = useRef(false);

  const flush = useCallback(async () => {
    if (busy.current || blocked.current) return;
    busy.current = true;
    try {
      while (latest.current.content !== saved.current) {
        const sending = latest.current;
        setStatus("saving");
        const body = `{"version":${version.current},"data":${sending.data}}`;
        const response = await fetch(`/api/boards/${boardId}`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body,
          keepalive: body.length < KEEPALIVE_LIMIT,
        });
        if (response.status === 409) {
          blocked.current = true;
          setStatus("conflict");
          return;
        }
        if (!response.ok) throw new Error(String(response.status));
        version.current = ((await response.json()) as { version: number }).version;
        saved.current = sending.content;
      }
      setStatus("saved");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }, [boardId]);

  useEffect(() => {
    latest.current = { data, content };
    if (content === saved.current) return;
    const timer = setTimeout(flush, DELAY);
    return () => clearTimeout(timer);
  }, [data, content, flush]);

  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && void flush();
    const onLeave = (event: BeforeUnloadEvent) => {
      if (latest.current.content === saved.current) return;
      void flush();
      event.preventDefault();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onLeave);
      void flush(); // leaving through the menu
    };
  }, [flush]);

  return { status, retry: flush };
}
