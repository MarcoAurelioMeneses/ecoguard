import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AlertFeedView } from "./alerts-page";

describe("AlertFeedView", () => {
  it("shows source, severity and the timestamp", () => {
    render(
      <AlertFeedView
        feed={{
          sources: [
            {
              id: "cemaden",
              label: "CEMADEN",
              status: "unavailable",
              detail: "PED exige token",
              updatedAt: null,
            },
          ],
          items: [
            {
              source: "inmet",
              severity: "alto",
              title: "Chuvas Intensas",
              detail: "Município 3550308",
              observedAt: "2026-12-01T12:16:00Z",
              updatedAt: "2026-12-01T12:30:00Z",
              districtCode: null,
              districtName: null,
            },
          ],
        }}
      />,
    );
    expect(screen.getByText("CEMADEN")).toBeInTheDocument();
    expect(screen.getByText("indisponível")).toBeInTheDocument();
    expect(screen.getByText(/não está ligado nesta versão/)).toBeInTheDocument();
    expect(screen.queryByText(/PED exige token/)).not.toBeInTheDocument();
    expect(screen.queryByText(/ECOGUARD_/)).not.toBeInTheDocument();
    expect(screen.getByText("Chuvas Intensas")).toBeInTheDocument();
    expect(screen.getByText("Alto")).toBeInTheDocument();
    expect(screen.queryByText(/2026-12-01T12:16:00Z/)).not.toBeInTheDocument();
    expect(screen.getAllByText(/Fonte INMET/).length).toBeGreaterThan(0);
    expect(screen.getByText("Município 3550308")).toBeInTheDocument();
  });
});
