"use client";

import { useCallback, useEffect, useState } from "react";
import { messageFrom, type LoadState } from "@/lib/load-state";
import { listAlerts } from "../api/alerts";
import type { AlertFeed } from "../model/alert";

export function useAlerts() {
  const [state, setState] = useState<LoadState<AlertFeed>>({ status: "loading" });

  const load = useCallback(() => {
    setState({ status: "loading" });
    listAlerts()
      .then((feed) => setState({ status: "ready", data: feed }))
      .catch((error: unknown) => {
        setState({ status: "error", message: messageFrom(error, "Não foi possível carregar os alertas") });
      });
  }, []);

  useEffect(() => {
    let live = true;
    listAlerts()
      .then((feed) => {
        if (live) {
          setState({ status: "ready", data: feed });
        }
      })
      .catch((error: unknown) => {
        if (live) {
          setState({ status: "error", message: messageFrom(error, "Não foi possível carregar os alertas") });
        }
      });
    return () => {
      live = false;
    };
  }, []);

  return { state, reload: load };
}
