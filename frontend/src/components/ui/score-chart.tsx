import { EmptyState } from "@/components/ui/states";
import { Freshness } from "@/components/ui/freshness";
import { chartFrame, hasAnyValue, plotValues, shortDate, type ChartPoint } from "./score-series";

const series = [
  { id: "environmental", label: "Ambiental", color: "var(--accent)" },
  { id: "health", label: "Saúde", color: "var(--alto)" },
  { id: "social", label: "Social", color: "var(--baixo)" },
] as const;

export function ScoreChart({
  title,
  points,
  updatedAt,
}: {
  title: string;
  points: ChartPoint[];
  updatedAt: string | null;
}) {
  const missing = series
    .filter((item) => points.every((point) => point[item.id] == null))
    .map((item) => item.label);
  const plotted = series.filter((item) => !missing.includes(item.label));

  if (!hasAnyValue(points)) {
    return (
      <figure className="kpi">
        <figcaption>{title}</figcaption>
        <EmptyState
          title="Sem série para desenhar"
          detail={
            points.length === 0
              ? "Ainda não há dias de nota para este recorte."
              : "Os dias existem, mas nenhum pilar tem número nesta janela."
          }
        />
      </figure>
    );
  }

  const first = points[0]?.scoreDate;
  const last = points.at(-1)?.scoreDate;
  const label = plotted.map((item) => item.label).join(", ");

  return (
    <figure className="kpi">
      <figcaption>
        {title}
        {missing.length > 0 ? ` ${missing.join(" e ")} sem dado nesta série.` : ""}
      </figcaption>
      {updatedAt ? <Freshness source="EcoGuard" updatedAt={updatedAt} /> : null}
      <svg
        className="score-chart"
        role="img"
        aria-label={`Série de ${points.length} dias: ${label}`}
        viewBox={`0 0 ${chartFrame.width} ${chartFrame.height}`}
      >
        <line
          x1={chartFrame.pad.left}
          y1={chartFrame.pad.top}
          x2={chartFrame.pad.left}
          y2={chartFrame.height - chartFrame.pad.bottom}
          stroke="currentColor"
        />
        <line
          x1={chartFrame.pad.left}
          y1={chartFrame.height - chartFrame.pad.bottom}
          x2={chartFrame.width - chartFrame.pad.right}
          y2={chartFrame.height - chartFrame.pad.bottom}
          stroke="currentColor"
        />
        <text x="4" y={chartFrame.pad.top + 4} fill="currentColor" fontSize="12">
          100
        </text>
        <text x="12" y={chartFrame.height - chartFrame.pad.bottom} fill="currentColor" fontSize="12">
          0
        </text>
        {first ? (
          <text x={chartFrame.pad.left} y={chartFrame.height - 8} fill="currentColor" fontSize="12">
            {shortDate(first)}
          </text>
        ) : null}
        {last && last !== first ? (
          <text
            x={chartFrame.width - chartFrame.pad.right}
            y={chartFrame.height - 8}
            fill="currentColor"
            fontSize="12"
            textAnchor="end"
          >
            {shortDate(last)}
          </text>
        ) : null}
        {plotted.map((item) => {
          const drawn = plotValues(points.map((point) => point[item.id]));
          return (
            <g key={item.id}>
              {drawn.path ? <path d={drawn.path} fill="none" stroke={item.color} strokeWidth="2.5" /> : null}
              {drawn.dots.map((dot, index) => (
                <circle key={`${item.id}-${index}`} cx={dot.x} cy={dot.y} r="3" fill={item.color} />
              ))}
            </g>
          );
        })}
      </svg>
      <ul className="chart-legend">
        {plotted.map((item) => (
          <li key={item.id}>
            <span className={`legend-swatch series-${item.id}`} />
            {item.label}
          </li>
        ))}
      </ul>
    </figure>
  );
}
