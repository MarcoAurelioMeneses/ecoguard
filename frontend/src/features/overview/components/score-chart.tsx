import { Freshness } from "@/components/ui/freshness";

export function ScoreChart({
  districtCount,
  updatedAt,
  days,
}: {
  districtCount: number;
  updatedAt: string | null;
  days: number;
}) {
  return (
    <figure className="kpi">
      <figcaption>
        {districtCount} distritos carregados do GeoSampa.{" "}
        {days > 0 ? `Série de ${days} dias.` : "A série de notas fica vazia até o job de notas rodar."}
      </figcaption>
      {updatedAt ? <Freshness source="EcoGuard" updatedAt={updatedAt} /> : null}
      <svg
        className="empty-chart"
        role="img"
        aria-label={days > 0 ? `Série de ${days} dias` : "Sem série de notas"}
        viewBox="0 0 640 120"
      >
        <line x1="16" y1="96" x2="624" y2="96" stroke="currentColor" />
        <text x="16" y="56" fill="currentColor" fontSize="14">
          {days > 0 ? `${days} dias na série` : "Sem dado"}
        </text>
      </svg>
    </figure>
  );
}
