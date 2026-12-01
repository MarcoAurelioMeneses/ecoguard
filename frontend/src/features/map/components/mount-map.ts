import { setWorkerUrl, type GeoJSONSource, type Map as MapLibreMap } from "maplibre-gl";
import { boundsOf } from "@/features/district/model/bounds";
import type { District, RiskClass } from "@/features/district/model/district";

let workerConfigured = false;

export type MapLayer = "environmental" | "health" | "social" | "overall";

export type DistrictMapHandle = {
  setData(): void;
  remove(): void;
};

const classLabel: Record<RiskClass, string> = {
  baixo: "Baixo",
  moderado: "Moderado",
  alto: "Alto",
  critico: "Crítico",
  nodata: "Sem dado",
};

function token(styles: CSSStyleDeclaration, name: string): string {
  const value = styles.getPropertyValue(name).trim();
  if (!value) {
    throw new Error(`missing design token ${name}`);
  }
  return value;
}

export function layerValue(district: District, layer: MapLayer): number | null {
  const score = district.score;
  if (!score) {
    return null;
  }
  if (layer === "environmental") return score.environmental;
  if (layer === "health") return score.health;
  if (layer === "social") return score.social;
  return score.overall;
}

export function layerClass(district: District, layer: MapLayer): RiskClass {
  const score = district.score;
  if (!score) {
    return "nodata";
  }
  if (layer === "environmental") return score.environmentalClass;
  if (layer === "health") return score.healthClass;
  if (layer === "social") return score.socialClass;
  return score.overallClass;
}

function scoreLabel(district: District, layer: MapLayer): string {
  const value = layerValue(district, layer);
  if (value == null) {
    return "sem dado neste pilar";
  }
  return `${value.toFixed(0)} · ${classLabel[layerClass(district, layer)]}`;
}

function collection(districts: District[], layer: MapLayer): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: districts.map((district) => ({
      type: "Feature" as const,
      properties: {
        code: district.code,
        name: district.name,
        klass: layerClass(district, layer),
        scoreLabel: scoreLabel(district, layer),
      },
      geometry: district.geometry,
    })),
  };
}

function tooltip(name: string, score: string): HTMLElement {
  const root = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = name;
  const line = document.createElement("div");
  line.textContent = score;
  root.append(title, line);
  return root;
}

export async function mountDistrictMap(
  container: HTMLElement,
  read: () => { districts: District[]; layer: MapLayer },
  onSelect: (code: string) => void,
): Promise<DistrictMapHandle> {
  const maplibre = await import("maplibre-gl");
  if (!workerConfigured) {
    setWorkerUrl("/maplibre-gl-worker.mjs");
    workerConfigured = true;
  }
  const styles = getComputedStyle(container);
  const map: MapLibreMap = new maplibre.Map({
    container,
    style: {
      version: 8,
      sources: {},
      layers: [{ id: "bg", type: "background", paint: { "background-color": token(styles, "--bg") } }],
    },
    center: [-46.63, -23.55],
    zoom: 9,
    attributionControl: false,
  });
  map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
  const popup = new maplibre.Popup({ closeButton: false, closeOnClick: false, offset: 12 });
  let ready = false;

  function paint() {
    const source = map.getSource("districts") as GeoJSONSource | undefined;
    const current = read();
    source?.setData(collection(current.districts, current.layer));
  }

  map.on("load", () => {
    const current = read();
    map.addSource("districts", { type: "geojson", data: collection(current.districts, current.layer) });
    map.addLayer({
      id: "district-fill",
      type: "fill",
      source: "districts",
      paint: {
        "fill-color": [
          "match",
          ["get", "klass"],
          "baixo",
          token(styles, "--baixo"),
          "moderado",
          token(styles, "--moderado"),
          "alto",
          token(styles, "--alto"),
          "critico",
          token(styles, "--critico"),
          token(styles, "--nodata"),
        ],
        "fill-opacity": 0.95,
      },
    });
    map.addLayer({
      id: "district-line",
      type: "line",
      source: "districts",
      paint: { "line-color": token(styles, "--mapstroke"), "line-width": 1.25 },
    });
    map.on("mousemove", "district-fill", (event) => {
      map.getCanvas().style.cursor = "pointer";
      const feature = event.features?.[0];
      const name = String(feature?.properties?.name ?? "Distrito");
      const score = String(feature?.properties?.scoreLabel ?? "sem dado neste pilar");
      popup.setLngLat(event.lngLat).setDOMContent(tooltip(name, score)).addTo(map);
    });
    map.on("mouseleave", "district-fill", () => {
      map.getCanvas().style.cursor = "";
      popup.remove();
    });
    map.on("click", "district-fill", (event) => {
      const code = event.features?.[0]?.properties?.code;
      if (code) {
        onSelect(String(code));
      }
    });
    const bounds = boundsOf(current.districts);
    if (bounds) {
      map.fitBounds(bounds, { padding: 28, animate: false });
    }
    ready = true;
  });

  return {
    setData() {
      if (ready) {
        paint();
      }
    },
    remove() {
      popup.remove();
      map.remove();
    },
  };
}
