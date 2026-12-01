"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Freshness } from "@/components/ui/freshness";
import { ViewToggle } from "@/components/ui/view-toggle";
import { scoreSources } from "@/features/district/model/score-sources";
import { DistrictTable } from "@/features/district/components/district-table";
import type { District, RiskClass } from "@/features/district/model/district";
import { events, track } from "@/lib/analytics/tracker";
import { layerValue, mountDistrictMap, type DistrictMapHandle, type MapLayer } from "./mount-map";
import "maplibre-gl/dist/maplibre-gl.css";

const layers: { id: MapLayer; label: string }[] = [
  { id: "environmental", label: "Ambiental" },
  { id: "health", label: "Saúde" },
  { id: "social", label: "Social" },
  { id: "overall", label: "Geral" },
];

const legend: { id: RiskClass; label: string }[] = [
  { id: "baixo", label: "Baixo" },
  { id: "moderado", label: "Moderado" },
  { id: "alto", label: "Alto" },
  { id: "critico", label: "Crítico" },
  { id: "nodata", label: "Sem dado" },
];

function firstLayer(districts: District[]): MapLayer {
  const order: MapLayer[] = ["overall", "environmental", "social", "health"];
  return order.find((id) => districts.some((district) => layerValue(district, id) != null)) ?? "overall";
}

function dateLabel(iso: string): string {
  const [year, month, day] = iso.split("-");
  return day && month && year ? `${day}/${month}/${year}` : iso;
}

export function RiskMap({
  districts,
  dates,
  selectedDate,
  onDate,
  refreshing,
}: {
  districts: District[];
  dates: string[];
  selectedDate: string | null;
  onDate: (date: string | null) => void;
  refreshing: boolean;
}) {
  const router = useRouter();
  const [table, setTable] = useState(false);
  const [layer, setLayer] = useState<MapLayer>(() => firstLayer(districts));
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef<DistrictMapHandle | null>(null);
  const latest = useRef({ districts, layer });
  const hasValue = districts.some((district) => layerValue(district, layer) != null);
  const updatedAt = districts
    .map((district) => district.score?.scoreDate)
    .filter((date): date is string => Boolean(date))
    .sort()
    .at(-1);
  const layerLabel = layers.find((item) => item.id === layer)?.label ?? "Geral";

  useEffect(() => {
    if (table || !host.current) {
      return;
    }
    let cancelled = false;
    let created: DistrictMapHandle | undefined;
    void mountDistrictMap(
      host.current,
      () => latest.current,
      (code) => {
        router.push(`/districts/${encodeURIComponent(code)}`);
      },
    ).then((map) => {
      if (cancelled) {
        map.remove();
        return;
      }
      created = map;
      handle.current = map;
      map.setData();
    });
    return () => {
      cancelled = true;
      created?.remove();
      handle.current = null;
    };
  }, [router, table]);

  useEffect(() => {
    latest.current = { districts, layer };
    handle.current?.setData();
  }, [districts, layer]);

  function choose(next: MapLayer) {
    setLayer(next);
    track(events.mapLayerViewed, { layer: next });
  }

  return (
    <section className="stack">
      <div className="toolbar">
        <div className="segment" role="group" aria-label="Camada de risco">
          {layers.map((item) => (
            <button
              key={item.id}
              type="button"
              className={layer === item.id ? "control is-on" : "control"}
              aria-pressed={layer === item.id}
              onClick={() => choose(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="date-field">
          Data
          <select
            className="control"
            value={selectedDate ?? ""}
            onChange={(event) => onDate(event.target.value || null)}
          >
            <option value="">Mais recente</option>
            {dates.map((date) => (
              <option key={date} value={date}>
                {dateLabel(date)}
              </option>
            ))}
          </select>
        </label>
        <ViewToggle table={table} graphicLabel="Mapa" onChange={setTable} />
      </div>
      <p className="meta">
        {hasValue
          ? `Camada ${layerLabel}. Passe o mouse para ver o distrito e a nota. Clique para abrir o detalhe, o histórico e o CSV.`
          : `A camada ${layerLabel} não tem número nesta data. Os outros pilares continuam no seletor.`}
      </p>
      {refreshing ? (
        <p className="meta" role="status">
          Atualizando a data…
        </p>
      ) : null}
      {hasValue ? <Freshness source={scoreSources[layer]} updatedAt={updatedAt ?? null} /> : null}
      {table ? (
        <DistrictTable districts={districts} />
      ) : (
        <div className="map-frame">
          <div
            ref={host}
            className="map-canvas"
            role="application"
            aria-label={`Distritos de São Paulo, camada ${layerLabel}`}
          />
          <ul className="map-legend" aria-label="Legenda das classes">
            {legend.map((item) => (
              <li key={item.id}>
                <span className={`legend-swatch ${item.id}`} />
                {item.label}
              </li>
            ))}
          </ul>
          <p className="meta">
            <Link href="/sources">Como as notas são calculadas</Link>
          </p>
        </div>
      )}
    </section>
  );
}
