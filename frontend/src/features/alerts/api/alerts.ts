import { apiBaseUrl } from "@/lib/api/client";
import type { AlertFeed, AlertItem, AlertSourceStatus } from "../model/alert";

function source(value: AlertSourceStatus): AlertSourceStatus {
  return {
    id: value.id,
    label: value.label,
    status: value.status === "available" ? "available" : "unavailable",
    detail: value.detail,
    updatedAt: value.updatedAt ?? null,
  };
}

function item(value: AlertItem): AlertItem {
  return {
    source: value.source,
    severity: value.severity,
    title: value.title,
    detail: value.detail,
    observedAt: value.observedAt,
    updatedAt: value.updatedAt ?? null,
    districtCode: value.districtCode ?? null,
    districtName: value.districtName ?? null,
  };
}

export async function listAlerts(): Promise<AlertFeed> {
  const response = await fetch(`${apiBaseUrl()}/alerts`, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`/alerts respondeu ${response.status}`);
  }
  const body = (await response.json()) as AlertFeed;
  return {
    sources: (body.sources ?? []).map(source),
    items: (body.items ?? []).map(item),
  };
}
