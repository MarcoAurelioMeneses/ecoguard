"use client";

import { formatFreshness, Freshness } from "@/components/ui/freshness";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useAlerts } from "../hooks/use-alerts";
import { publicDetail, severityLabel, sourceStatusNote, type AlertFeed } from "../model/alert";

export function AlertFeedView({ feed }: { feed: AlertFeed }) {
  return (
    <div className="stack">
      <h2>Fontes</h2>
      <ul className="source-list">
        {feed.sources.map((source) => (
          <li key={source.id} className="alert-card">
            <p>
              <strong>{source.label}</strong> {source.status === "available" ? "disponível" : "indisponível"}
            </p>
            {source.updatedAt ? <Freshness source={source.label} updatedAt={source.updatedAt} /> : null}
            <p className="meta">{sourceStatusNote(source)}</p>
          </li>
        ))}
      </ul>
      <h2>Alertas</h2>
      {feed.items.length === 0 ? (
        <EmptyState
          title="Nenhum alerta ativo"
          detail="INMET e INPE podem estar disponíveis e mesmo assim não ter evento no município."
        />
      ) : (
        <ul className="source-list">
          {feed.items.map((item) => (
            <li
              key={`${item.source}-${item.observedAt}-${item.title}`}
              className={`alert-card sev-${item.severity}`}
            >
              <p>
                <strong>{item.title}</strong> <span className="severity">{severityLabel(item.severity)}</span>
              </p>
              <p className="meta">
                Fonte {item.source.toUpperCase()}
                {item.districtName ? ` · ${item.districtName}` : ""}. Observado em{" "}
                {formatFreshness(item.observedAt)}.
              </p>
              <Freshness source={item.source.toUpperCase()} updatedAt={item.updatedAt ?? item.observedAt} />
              {publicDetail(item.detail) ? <p>{publicDetail(item.detail)}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AlertsPage() {
  const { state, reload } = useAlerts();
  if (state.status === "loading") {
    return <LoadingState label="Carregando os alertas…" />;
  }
  if (state.status === "error") {
    return <ErrorState message={state.message} onRetry={reload} />;
  }
  if (state.status === "empty") {
    return null;
  }
  return <AlertFeedView feed={state.data} />;
}
