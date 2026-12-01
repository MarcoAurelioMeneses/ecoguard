import { describe, expect, it } from "vitest";
import { districtCsv } from "./district-csv";
import type { District } from "./district";

const district: District = {
  code: "01",
  name: 'Sé, "centro"',
  abbreviation: "SE",
  subprefectureId: 1,
  areaKm2: 2.1,
  source: "geosampa:wfs:geoportal:distrito_municipal",
  sourceUpdatedAt: "2026-10-27T22:04:13.456Z",
  geometry: { type: "Polygon", coordinates: [] },
  score: {
    scoreDate: "2026-12-01",
    environmental: 10,
    health: 20,
    social: 30,
    overall: 18.5,
    heat: null,
    rain: null,
    dengue: null,
    environmentalCoverage: 0.5,
    healthCoverage: 1,
    socialCoverage: 0.5,
    environmentalClass: "baixo",
    healthClass: "moderado",
    socialClass: "moderado",
    overallClass: "baixo",
    environmentalComplete: false,
    healthComplete: true,
    socialComplete: false,
    grainNote: "dengue municipal",
  },
};

describe("districtCsv", () => {
  it("quotes names and keeps the source with the score date", () => {
    const csv = districtCsv(district);
    expect(csv.startsWith("campo,valor,fonte,atualizado_em\n")).toBe(true);
    expect(csv).toContain('"Sé, ""centro"""');
    expect(csv).toContain('nota_geral,18.5,"EcoGuard (0,40 ambiental, 0,35 saúde, 0,25 social)"');
    expect(csv).toContain("2026-12-01");
    expect(csv).toContain("geosampa:wfs:geoportal:distrito_municipal");
  });
});
