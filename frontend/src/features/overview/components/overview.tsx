"use client";

import { useState } from "react";
import { Freshness } from "@/components/ui/freshness";
import { RiskMark } from "@/components/ui/risk-mark";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { ViewToggle } from "@/components/ui/view-toggle";
import { DistrictTable } from "@/features/district/components/district-table";
import { useDistricts } from "@/features/district/hooks/use-districts";
import { scoreSources } from "@/features/district/model/score-sources";
import type { DistrictScore } from "@/features/district/model/district";
import { ScoreChart } from "@/components/ui/score-chart";
import { useCityScores } from "../hooks/use-city-scores";

function formatScore(value: number | null | undefined): string {
  return value == null ? "—" : value.toFixed(0);
}

function percent(value: number | null | undefined): number | null {
  return value == null ? null : value * 100;
}

function Kpi({
  title,
  value,
  level,
  source,
  updatedAt,
  note,
}: {
  title: string;
  value: string;
  level: DistrictScore["overallClass"];
  source: string;
  updatedAt: string | null;
  note: string;
}) {
  return (
    <article className="kpi">
      <h3>{title}</h3>
      <p className="num kpi-value">{value}</p>
      <RiskMark level={level} />
      <p className="meta">{note}</p>
      {updatedAt ? (
        <Freshness source={source} updatedAt={updatedAt} />
      ) : (
        <p className="meta">Sem nota publicada.</p>
      )}
    </article>
  );
}

export function Overview() {
  const { state, reload } = useDistricts();
  const city = useCityScores();
  const [table, setTable] = useState(false);
  const latest = city.status === "ready" ? city.data.latest : null;
  const scoreDate = latest?.scoreDate ?? null;

  return (
    <section className="stack">
      <div className="toolbar">
        <h2>Indicadores da cidade</h2>
        <ViewToggle table={table} onChange={setTable} />
      </div>
      {city.status === "error" ? <ErrorState message={city.message} /> : null}
      {state.status === "loading" ? <LoadingState label="Carregando distritos…" /> : null}
      {state.status === "error" ? <ErrorState message={state.message} onRetry={reload} /> : null}
      {state.status === "empty" ? (
        <EmptyState
          title="Nenhum distrito carregado"
          detail="Rode o coletor do GeoSampa para preencher os 96 distritos municipais."
        />
      ) : null}
      {state.status === "ready" ? (
        <>
          <div className="kpi-row">
            <Kpi
              title="Geral"
              value={formatScore(latest?.overall)}
              level={latest?.overallClass ?? "nodata"}
              source={scoreSources.overall}
              updatedAt={scoreDate}
              note="Média dos distritos. Publicada quando cada pilar chega a 50% de cobertura."
            />
            <Kpi
              title="Ambiental"
              value={formatScore(latest?.environmental)}
              level={latest?.environmentalClass ?? "nodata"}
              source={scoreSources.environmental}
              updatedAt={scoreDate}
              note={`Cobertura ${formatScore(percent(latest?.environmentalCoverage))}%`}
            />
            <Kpi
              title="Saúde"
              value={formatScore(latest?.health)}
              level={latest?.healthClass ?? "nodata"}
              source={scoreSources.health}
              updatedAt={scoreDate}
              note={`Cobertura ${formatScore(percent(latest?.healthCoverage))}%. Dengue municipal.`}
            />
            <Kpi
              title="Social"
              value={formatScore(latest?.social)}
              level={latest?.socialClass ?? "nodata"}
              source={scoreSources.social}
              updatedAt={scoreDate}
              note={`Cobertura ${formatScore(percent(latest?.socialCoverage))}%. Densidade e rede de esgoto.`}
            />
          </div>
          {table ? (
            <DistrictTable districts={state.data} />
          ) : (
            <ScoreChart
              title={`Média diária dos ${state.data.length} distritos.`}
              points={city.status === "ready" ? city.data.series : []}
              updatedAt={scoreDate}
            />
          )}
        </>
      ) : null}
    </section>
  );
}
