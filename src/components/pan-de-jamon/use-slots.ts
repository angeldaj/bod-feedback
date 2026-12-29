"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchHamBreadSlots, type HamBreadSlots, type HamBreadSlotsInput } from "@/lib/pan-de-jamon-api";

/** Junta los toques seguidos en «+» y «−» en una sola consulta. */
const DELAY_MS = 250;

/**
 * Horas en que cabe el carrito (la-bodega-api spec 209). Se consulta de nuevo
 * cada vez que cambia algo; `slots` es `null` mientras responde.
 */
export function useSlots(input: HamBreadSlotsInput | null) {
  const query = input && JSON.stringify(input);
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<{ query: string; slots: HamBreadSlots | null } | null>(null);

  useEffect(() => {
    if (!query) return;
    let alive = true;
    const timer = setTimeout(() => {
      fetchHamBreadSlots(JSON.parse(query) as HamBreadSlotsInput)
        .catch(() => null)
        .then((slots) => {
          if (alive) setAnswer({ query, slots });
        });
    }, DELAY_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [query, attempt]);

  const current = answer?.query === query ? answer : null;
  const refresh = useCallback(() => {
    setAnswer(null);
    setAttempt((n) => n + 1);
  }, []);
  return { slots: current?.slots ?? null, failed: current !== null && current.slots === null, refresh };
}
