"use client";

import { useEffect, useState } from "react";
import { messageFrom, type LoadState } from "@/lib/load-state";
import { loadCityScores, type CityScores } from "../api/city-scores";

export type { CityScores };

export function useCityScores() {
  const [state, setState] = useState<LoadState<CityScores>>({ status: "loading" });

  useEffect(() => {
    let live = true;
    loadCityScores()
      .then((data) => {
        if (!live) {
          return;
        }
        setState({ status: "ready", data });
      })
      .catch((error: unknown) => {
        if (!live) {
          return;
        }
        setState({
          status: "error",
          message: messageFrom(error, "Não foi possível carregar as notas da cidade"),
        });
      });
    return () => {
      live = false;
    };
  }, []);

  return state;
}
