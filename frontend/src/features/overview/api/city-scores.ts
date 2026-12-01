import { toScore } from "@/features/district/api/districts";
import { http } from "@/lib/api/client";
import type { DistrictScore, ScoreSeriesPoint } from "@/features/district/model/district";

export type CityScores = {
  latest: DistrictScore | null;
  series: ScoreSeriesPoint[];
};

export async function loadCityScores(): Promise<CityScores> {
  const summary = await http.scoreSummary();
  return {
    latest: toScore(summary.latest),
    series: (summary.series ?? []).map((point) => ({
      scoreDate: point.scoreDate,
      heat: point.heat ?? null,
      rain: point.rain ?? null,
      dengue: point.dengue ?? null,
      environmental: point.environmental ?? null,
      health: point.health ?? null,
      social: point.social ?? null,
    })),
  };
}
