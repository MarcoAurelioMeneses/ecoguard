import Link from "next/link";
import { Freshness } from "@/components/ui/freshness";
import { RiskMark } from "@/components/ui/risk-mark";
import type { District } from "../model/district";
import { scoreSources } from "../model/score-sources";

export function DistrictTable({ districts }: { districts: District[] }) {
  if (districts.length === 0) {
    return <p className="state">Nenhum distrito nesta tabela.</p>;
  }
  return (
    <table className="data-table">
      <caption className="sr-only">Distritos e disponibilidade da nota</caption>
      <thead>
        <tr>
          <th scope="col">Distrito</th>
          <th scope="col">Código</th>
          <th scope="col">Área km²</th>
          <th scope="col">Nota</th>
        </tr>
      </thead>
      <tbody>
        {districts.map((district) => (
          <tr key={district.code}>
            <td>
              <Link href={`/districts/${district.code}`}>{district.name}</Link>
            </td>
            <td className="num">{district.code}</td>
            <td className="num">
              {district.areaKm2 ?? "—"}
              <Freshness source={district.source} updatedAt={district.sourceUpdatedAt} />
            </td>
            <td>
              <p>
                <RiskMark level={district.score?.environmentalClass ?? "nodata"} /> Ambiental{" "}
                <span className="num">{district.score?.environmental?.toFixed(1) ?? "—"}</span>
              </p>
              <p>
                <RiskMark level={district.score?.healthClass ?? "nodata"} /> Saúde{" "}
                <span className="num">{district.score?.health?.toFixed(1) ?? "—"}</span>
              </p>
              <p>
                <RiskMark level={district.score?.socialClass ?? "nodata"} /> Social{" "}
                <span className="num">{district.score?.social?.toFixed(1) ?? "—"}</span>
              </p>
              <p>
                <RiskMark level={district.score?.overallClass ?? "nodata"} /> Geral{" "}
                <span className="num">{district.score?.overall?.toFixed(1) ?? "—"}</span>
              </p>
              {district.score ? (
                <Freshness source={scoreSources.overall} updatedAt={district.score.scoreDate} />
              ) : (
                <p className="freshness">Sem nota publicada.</p>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
