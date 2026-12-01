"use client";

import { Freshness } from "@/components/ui/freshness";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { useRiskConfig } from "../hooks/use-risk-config";

const catalog = [
  ["COVISA", "Dengue cumulativa por distrito, boletim da Secretaria Municipal da Saúde. Citar a fonte."],
  [
    "Open-Meteo",
    "Previsão e qualidade do ar no ponto de cada distrito. CC BY 4.0. O tier gratuito é não comercial.",
  ],
  [
    "INPE",
    "Focos diários no município, agregados por distrito. Entram no feed de alertas. Citar o Programa Queimadas.",
  ],
  ["IBGE", "Censo 2022 por distrito: população e esgoto. A renda não está nesta versão."],
  ["GeoSampa", "96 distritos municipais, WFS geoportal:distrito_municipal."],
  [
    "INMET",
    "Avisos públicos sem token. Observação de estação não entra: não há token e o BDMEP é pedido manual.",
  ],
  ["CEMADEN", "Desligado. A PED exige token. ECOGUARD_CEMADEN_ALERTS_ENABLED=false."],
  ["CETESB e DataSUS", "Sem API anônima estável. Não alimentam a nota."],
];

export function Sources() {
  const config = useRiskConfig();
  return (
    <section className="stack">
      <h2>Pesos e catálogo</h2>
      {config.status === "loading" ? <LoadingState label="Carregando os pesos da nota…" /> : null}
      {config.status === "error" ? <ErrorState message={config.message} /> : null}
      {config.status === "ready" ? (
        <>
          <p className="formula">
            Geral = {config.data.environmental} ambiental + {config.data.health} saúde + {config.data.social}{" "}
            social ({config.data.status})
          </p>
          <Freshness source="marts.risk_score_config" updatedAt={config.data.updatedAt} />
        </>
      ) : null}
      <h2>Atribuição</h2>
      <p>
        Weather data by Open-Meteo.com. Air quality data by Open-Meteo.com. Licença CC BY 4.0. Focos de
        queimada: INPE Programa Queimadas. Censo: IBGE. Dengue: COVISA, citar a Secretaria Municipal da Saúde.
      </p>
      <table className="data-table">
        <caption className="sr-only">Fontes de dados</caption>
        <thead>
          <tr>
            <th scope="col">Fonte</th>
            <th scope="col">Situação</th>
          </tr>
        </thead>
        <tbody>
          {catalog.map(([name, detail]) => (
            <tr key={name}>
              <td>{name}</td>
              <td>{detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
