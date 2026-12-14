"use client";

import { useCallback, useEffect, useState } from "react";
import { useMember } from "@/lib/member-session";

type State<T> = { loading: boolean; error: boolean; data: T };

/**
 * Carga datos de pan de jamón del socio (la-bodega-api spec 194) con su sesión
 * y los vuelve a pedir al regresar a la pestaña: el pago se verifica fuera de
 * esta pantalla.
 */
export function useHamBreadClub<T>(fetcher: (accessToken: string) => Promise<T>, empty: T) {
  const { member, authedRequest } = useMember();
  const memberId = member?.id ?? null;
  const [state, setState] = useState<State<T>>({ loading: true, error: false, data: empty });

  const request = useCallback(
    () => (memberId ? authedRequest(fetcher) : Promise.reject(new Error("Sin sesión"))),
    // `fetcher` es una función de módulo estable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [memberId, authedRequest],
  );

  const apply = useCallback((promise: Promise<T>) => {
    promise
      .then((data) => setState({ loading: false, error: false, data }))
      .catch(() => setState((current) => ({ ...current, loading: false, error: true })));
  }, []);

  useEffect(() => {
    if (!memberId) return;
    apply(request());
    const onVisible = () => {
      if (document.visibilityState === "visible") apply(request());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [memberId, request, apply]);

  return { ...state, reload: () => apply(request()) };
}
