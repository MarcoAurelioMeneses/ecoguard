"use client";

import { useEffect, useState } from "react";
import { districtHistory } from "../api/districts";
import type { DistrictDay } from "../model/district";

export function useDistrictHistory(code: string): DistrictDay[] | null | "error" {
  const [history, setHistory] = useState<DistrictDay[] | null | "error">(null);

  useEffect(() => {
    let live = true;
    districtHistory(code)
      .then((rows) => {
        if (live) {
          setHistory(rows);
        }
      })
      .catch(() => {
        if (live) {
          setHistory("error");
        }
      });
    return () => {
      live = false;
    };
  }, [code]);

  return history;
}
