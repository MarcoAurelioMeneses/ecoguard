"use client";

import { useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useDistricts } from "@/features/district/hooks/use-districts";
import { useCityScores } from "@/features/overview/hooks/use-city-scores";
import { RiskMap } from "./risk-map";

export function MapScreen() {
  const [on, setOn] = useState<string | null>(null);
  const { state, shown, reload } = useDistricts(on);
  const city = useCityScores();
  const dates =
    city.status === "ready"
      ? city.data.series
          .map((point) => point.scoreDate)
          .slice()
          .reverse()
      : [];

  if (!shown && state.status === "loading") {
    return <LoadingState label="Carregando a camada de distritos…" />;
  }
  if (!shown && state.status === "error") {
    return <ErrorState message={state.message} onRetry={reload} />;
  }
  if (!shown) {
    return (
      <EmptyState
        title="Nenhum distrito carregado"
        detail="O coletor do GeoSampa ainda não gravou os 96 distritos."
      />
    );
  }
  return (
    <>
      {state.status === "error" ? <ErrorState message={state.message} onRetry={reload} /> : null}
      <RiskMap
        districts={shown}
        dates={dates}
        selectedDate={on}
        onDate={setOn}
        refreshing={state.status === "loading"}
      />
    </>
  );
}
