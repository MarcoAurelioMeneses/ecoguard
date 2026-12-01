import { describe, expect, it } from "vitest";
import { publicDetail, sourceStatusNote } from "./alert";

describe("alert copy", () => {
  it("keeps a disabled source as a calm note", () => {
    const note = sourceStatusNote({
      id: "cemaden",
      label: "CEMADEN",
      status: "unavailable",
      detail: "ECOGUARD_CEMADEN_ALERTS_ENABLED permanece false. token em https://sws.cemaden.gov.br",
      updatedAt: null,
    });
    expect(note).toMatch(/não está ligado/);
    expect(note).not.toMatch(/ECOGUARD_|token|https:/);
  });

  it("drops technical item text and keeps a plain sentence", () => {
    expect(publicDetail("Exception in thread token")).toBeNull();
    expect(publicDetail("Aviso para São Paulo.")).toBe("Aviso para São Paulo.");
  });
});
