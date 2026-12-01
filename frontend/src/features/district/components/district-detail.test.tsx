import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { District } from "../model/district";
import { DistrictBody } from "./district-detail";

const district: District = {
  code: "1",
  name: "AGUA RASA",
  abbreviation: null,
  subprefectureId: null,
  areaKm2: 7.1,
  source: "geosampa",
  sourceUpdatedAt: null,
  geometry: { type: "Polygon", coordinates: [] },
  score: {
    scoreDate: "2026-12-01",
    environmental: 21.48,
    health: null,
    social: 28.05,
    overall: null,
    heat: null,
    rain: null,
    dengue: null,
    environmentalCoverage: 1,
    healthCoverage: 0,
    socialCoverage: 0.5,
    environmentalClass: "baixo",
    healthClass: "nodata",
    socialClass: "baixo",
    overallClass: "nodata",
    environmentalComplete: true,
    healthComplete: false,
    socialComplete: false,
    grainNote: null,
  },
};

describe("DistrictBody", () => {
  it("keeps the pillars that have a number when health and overall are nodata", () => {
    render(<DistrictBody district={district} history={[]} />);
    expect(screen.getByText("21.5")).toBeInTheDocument();
    expect(screen.getByText("28.1")).toBeInTheDocument();
    expect(screen.getAllByText("Sem dado neste pilar.").length).toBeGreaterThan(0);
    expect(screen.queryByText(/ainda não foram calculadas/)).not.toBeInTheDocument();
    expect(screen.getByText("Sem série para desenhar")).toBeInTheDocument();
  });
});
