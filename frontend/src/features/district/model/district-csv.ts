import type { District } from "./district";
import { scoreSources } from "./score-sources";

function cell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

function line(field: string, value: string, source: string, updatedAt: string): string {
  return [field, value, source, updatedAt].map(cell).join(",");
}

export function districtCsv(district: District): string {
  const score = district.score;
  const scoreDate = score?.scoreDate ?? "";
  const rows = [
    line("campo", "valor", "fonte", "atualizado_em"),
    line("codigo", district.code, district.source, district.sourceUpdatedAt ?? ""),
    line("nome", district.name, district.source, district.sourceUpdatedAt ?? ""),
    line(
      "area_km2",
      district.areaKm2 == null ? "" : String(district.areaKm2),
      district.source,
      district.sourceUpdatedAt ?? "",
    ),
    line("nota_geral", score?.overall == null ? "" : String(score.overall), scoreSources.overall, scoreDate),
    line(
      "nota_ambiental",
      score?.environmental == null ? "" : String(score.environmental),
      scoreSources.environmental,
      scoreDate,
    ),
    line("nota_saude", score?.health == null ? "" : String(score.health), scoreSources.health, scoreDate),
    line("nota_social", score?.social == null ? "" : String(score.social), scoreSources.social, scoreDate),
    line(
      "cobertura_ambiental",
      score?.environmentalCoverage == null ? "" : String(score.environmentalCoverage),
      scoreSources.environmental,
      scoreDate,
    ),
    line(
      "cobertura_saude",
      score?.healthCoverage == null ? "" : String(score.healthCoverage),
      scoreSources.health,
      scoreDate,
    ),
    line(
      "cobertura_social",
      score?.socialCoverage == null ? "" : String(score.socialCoverage),
      scoreSources.social,
      scoreDate,
    ),
    line("observacao", score?.grainNote ?? "", "EcoGuard", scoreDate),
  ];
  return `${rows.join("\n")}\n`;
}
