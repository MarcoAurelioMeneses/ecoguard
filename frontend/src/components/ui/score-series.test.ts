import { describe, expect, it } from "vitest";
import { hasAnyValue, plotValues } from "./score-series";

describe("plotValues", () => {
  it("draws nothing when every day is empty", () => {
    expect(plotValues([null, null])).toEqual({ path: null, dots: [] });
    expect(hasAnyValue([{ scoreDate: "2026-12-01", environmental: null, health: null, social: null }])).toBe(
      false,
    );
  });

  it("keeps a gap as two strokes", () => {
    const drawn = plotValues([10, null, 40]);
    expect(drawn.dots).toHaveLength(2);
    expect(drawn.path).toMatch(/^M/);
    expect(drawn.path).not.toContain("L");
  });

  it("connects days that have a number", () => {
    const drawn = plotValues([10, 20]);
    expect(drawn.path).toContain("L");
    expect(drawn.dots).toHaveLength(2);
  });
});
