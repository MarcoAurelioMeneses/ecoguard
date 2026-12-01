export function formatFreshness(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: value.includes("T") ? "short" : undefined,
    timeZone: "America/Sao_Paulo",
  }).format(date);
}

export function Freshness({ source, updatedAt }: { source: string; updatedAt: string | null | undefined }) {
  return (
    <p className="freshness">
      Fonte {source}. Atualizado em {updatedAt ? formatFreshness(updatedAt) : "sem data"}.
    </p>
  );
}
