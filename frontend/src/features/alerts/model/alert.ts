export type AlertSourceStatus = {
  id: string;
  label: string;
  status: "available" | "unavailable";
  detail: string;
  updatedAt: string | null;
};

export type AlertItem = {
  source: string;
  severity: string;
  title: string;
  detail: string;
  observedAt: string;
  updatedAt: string | null;
  districtCode: string | null;
  districtName: string | null;
};

export type AlertFeed = {
  sources: AlertSourceStatus[];
  items: AlertItem[];
};

const severities: Record<string, string> = {
  info: "Informação",
  moderado: "Moderado",
  alto: "Alto",
  critico: "Crítico",
};

export function severityLabel(severity: string): string {
  return severities[severity] ?? severity;
}
