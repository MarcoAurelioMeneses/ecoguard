"use client";

import { useCallback, useEffect, useState } from "react";
import { messageFrom, type LoadState } from "@/lib/load-state";
import { listDistricts } from "../api/districts";
import type { District } from "../model/district";

function settle(districts: District[]): LoadState<District[]> {
  return districts.length === 0 ? { status: "empty" } : { status: "ready", data: districts };
}

export function useDistricts(on?: string | null) {
  const date = on ?? null;
  const [query, setQuery] = useState(date);
  const [state, setState] = useState<LoadState<District[]>>({ status: "loading" });
  const [shown, setShown] = useState<District[] | null>(null);

  if (query !== date) {
    setQuery(date);
    setState({ status: "loading" });
  }

  const apply = useCallback((districts: District[]) => {
    const next = settle(districts);
    setState(next);
    setShown(next.status === "ready" ? next.data : null);
  }, []);

  const load = useCallback(() => {
    setState({ status: "loading" });
    listDistricts(date)
      .then(apply)
      .catch((error: unknown) => {
        setState({ status: "error", message: messageFrom(error, "Não foi possível carregar os distritos") });
      });
  }, [apply, date]);

  useEffect(() => {
    let live = true;
    listDistricts(date)
      .then((districts) => {
        if (live) {
          apply(districts);
        }
      })
      .catch((error: unknown) => {
        if (live) {
          setState({
            status: "error",
            message: messageFrom(error, "Não foi possível carregar os distritos"),
          });
        }
      });
    return () => {
      live = false;
    };
  }, [apply, date]);

  return { state, shown, reload: load };
}
