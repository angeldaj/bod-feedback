"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchIncidentCatalog } from "./feedback-api";
import type { IncidentCatalogGroup } from "@/components/feedback/feedback-catalog";

export function useIncidentCatalog() {
  const [groups, setGroups] = useState<IncidentCatalogGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const active = useRef(true);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(() => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    return fetchIncidentCatalog(controller.signal).then(next => {
      if (active.current && !controller.signal.aborted) { setGroups(next); setError(null); }
    }).catch(() => {
      if (active.current && !controller.signal.aborted) setError("No pudimos cargar las opciones. Reintenta para continuar.");
    }).finally(() => {
      if (active.current && !controller.signal.aborted) setLoading(false);
    });
  }, []);
  useEffect(() => {
    active.current = true;
    void refresh();
    const onFocus = () => { if (document.visibilityState === "visible") void refresh(); };
    window.addEventListener("focus", onFocus);
    const interval = window.setInterval(onFocus, 60_000);
    return () => {
      active.current = false;
      request.current?.abort();
      window.removeEventListener("focus", onFocus);
      window.clearInterval(interval);
    };
  }, [refresh]);
  return { groups, loading, error, refresh };
}
