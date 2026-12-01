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

const technical = /ECOGUARD_|https?:|token|Exception|stack|sws\.|apiprevmet/i;

/** Status copy for a source card. The API detail is technical and stays off the screen. */
export function sourceStatusNote(source: AlertSourceStatus): string {
  if (source.id === "cemaden") {
    return "O CEMADEN não está ligado nesta versão. Não há alerta de chuva forte ou deslizamento para mostrar.";
  }
  if (source.status !== "available") {
    return "Esta fonte não respondeu agora. Nenhum alerta foi inventado no lugar dela.";
  }
  if (source.id === "inmet") {
    return "Avisos meteorológicos públicos do INMET para o município de São Paulo.";
  }
  if (source.id === "inpe") {
    return "Focos de queimada do INPE nos últimos 7 dias. Lista vazia significa que o arquivo foi lido e não houve foco.";
  }
  return "Fonte disponível.";
}

export function publicDetail(detail: string): string | null {
  const text = detail.trim();
  if (!text || technical.test(text)) {
    return null;
  }
  return text;
}
