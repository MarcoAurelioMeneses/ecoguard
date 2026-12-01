"use client";

import Link from "next/link";
import { ScoreChart } from "@/components/ui/score-chart";
import { Freshness } from "@/components/ui/freshness";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { RiskMark } from "@/components/ui/risk-mark";
import { districtCsv } from "../model/district-csv";
import { scoreSources } from "../model/score-sources";
import type { District, DistrictDay, DistrictScore, RiskClass } from "../model/district";
import { useDistrictHistory } from "../hooks/use-district-history";
import { useDistrict } from "../hooks/use-district";

function downloadCsv(district: District) {
  const blob = new Blob([districtCsv(district)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ecoguard-distrito-${district.code}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function formatScore(value: number | null | undefined): string {
  return value == null ? "—" : value.toFixed(1);
}

function coverage(value: number | null | undefined): string {
  return value == null ? "—" : `${Math.round(value * 100)}%`;
}

function Pillar({
  title,
  value,
  level,
  note,
  source,
  updatedAt,
}: {
  title: string;
  value: number | null;
  level: RiskClass;
  note: string;
  source: string;
  updatedAt: string;
}) {
  return (
    <article className="kpi">
      <h3>{title}</h3>
      <p className="num kpi-value">{formatScore(value)}</p>
      <RiskMark level={value == null ? "nodata" : level} />
      <p className="meta">{value == null ? "Sem dado neste pilar." : note}</p>
      <Freshness source={source} updatedAt={updatedAt} />
    </article>
  );
}

export function DistrictBody({
  district,
  history,
}: {
  district: District;
  history: DistrictDay[] | null | "error";
}) {
  const score: DistrictScore | null = district.score;
  return (
    <article className="stack">
      <h2>{district.name}</h2>
      <p className="num">Código {district.code}</p>
      <p className="num">Área {district.areaKm2 ?? "desconhecida"} km²</p>
      <Freshness source={district.source} updatedAt={district.sourceUpdatedAt} />
      {score == null ? (
        <p className="meta">As notas deste distrito ainda não foram calculadas.</p>
      ) : (
        <div className="kpi-row">
          <Pillar
            title="Geral"
            value={score.overall}
            level={score.overallClass}
            note="Publicada quando cada pilar chega a 50% de cobertura."
            source={scoreSources.overall}
            updatedAt={score.scoreDate}
          />
          <Pillar
            title="Ambiental"
            value={score.environmental}
            level={score.environmentalClass}
            note={`Cobertura ${coverage(score.environmentalCoverage)}.`}
            source={scoreSources.environmental}
            updatedAt={score.scoreDate}
          />
          <Pillar
            title="Saúde"
            value={score.health}
            level={score.healthClass}
            note={`Cobertura ${coverage(score.healthCoverage)}. Dengue municipal.`}
            source={scoreSources.health}
            updatedAt={score.scoreDate}
          />
          <Pillar
            title="Social"
            value={score.social}
            level={score.socialClass}
            note={`Cobertura ${coverage(score.socialCoverage)}.`}
            source={scoreSources.social}
            updatedAt={score.scoreDate}
          />
        </div>
      )}
      {history === "error" ? (
        <p className="meta">O histórico não carregou. As notas do dia continuam acima.</p>
      ) : history == null ? (
        <LoadingState label="Carregando o histórico…" />
      ) : (
        <ScoreChart title="Histórico do distrito" points={history} updatedAt={score?.scoreDate ?? null} />
      )}
      <button type="button" className="control" onClick={() => downloadCsv(district)}>
        Exportar CSV
      </button>
      <Link href="/map">Voltar ao mapa</Link>
    </article>
  );
}

export function DistrictDetail({ code }: { code: string }) {
  const state = useDistrict(code);
  const history = useDistrictHistory(code);

  if (state.status === "loading") {
    return <LoadingState label="Carregando o distrito…" />;
  }
  if (state.status === "missing") {
    return (
      <div className="state">
        <p>Este código não está na camada carregada.</p>
        <Link href="/map">Voltar ao mapa</Link>
      </div>
    );
  }
  if (state.status === "error") {
    return <ErrorState message={state.message} />;
  }
  return <DistrictBody district={state.data} history={history} />;
}
