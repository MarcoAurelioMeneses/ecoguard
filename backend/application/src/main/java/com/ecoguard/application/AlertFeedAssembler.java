package com.ecoguard.application;

import com.ecoguard.application.AlertReadModel.AlertFeed;
import com.ecoguard.application.AlertReadModel.AlertItem;
import com.ecoguard.application.AlertReadModel.FireCount;
import com.ecoguard.application.AlertReadModel.SourceRun;
import com.ecoguard.application.AlertReadModel.SourceStatus;
import com.ecoguard.application.AlertReadModel.StoredAlert;
import com.ecoguard.domain.risk.FireAlerts;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Turns stored rows into the alerts screen. Does not invent a hydrological alert. */
public final class AlertFeedAssembler {
  public static final String CEMADEN_DETAIL =
      "Indisponível. A PED do CEMADEN (sws.cemaden.gov.br) exige o cabeçalho token e não há feed"
          + " público estável de alertas. ECOGUARD_CEMADEN_ALERTS_ENABLED permanece false. Nenhum"
          + " alerta hidrológico é inventado.";

  private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");

  private AlertFeedAssembler() {}

  public static AlertFeed assemble(
      SourceRun inpeRun,
      Instant inpeDataAt,
      List<FireCount> fires,
      SourceRun inmetRun,
      List<StoredAlert> inmet,
      SourceRun cemadenRun,
      List<StoredAlert> cemaden) {
    List<AlertItem> items = new ArrayList<>();
    for (FireCount fire : fires) {
      String title =
          fire.count() == 1
              ? "1 foco de queimada em " + fire.districtName()
              : fire.count() + " focos de queimada em " + fire.districtName();
      items.add(
          new AlertItem(
              "inpe",
              FireAlerts.severity(fire.count()),
              title,
              "Arquivo diário do INPE (município 3550308) cruzado com o distrito. Um foco não confirma a área queimada.",
              fire.date().atStartOfDay(ZONE).toInstant(),
              fire.extractedAt(),
              fire.districtCode(),
              fire.districtName()));
    }
    for (StoredAlert alert : inmet) {
      items.add(item(alert, null, null));
    }
    for (StoredAlert alert : cemaden) {
      items.add(item(alert, null, null));
    }
    items.sort(Comparator.comparing(AlertItem::observedAt).reversed());
    List<SourceStatus> sources =
        List.of(
            inpeStatus(inpeRun, inpeDataAt),
            inmetStatus(inmetRun, inmet),
            cemadenStatus(cemadenRun, cemaden));
    return new AlertFeed(sources, List.copyOf(items));
  }

  private static AlertItem item(StoredAlert alert, String districtCode, String districtName) {
    return new AlertItem(
        alert.source(),
        alert.severity(),
        alert.title(),
        alert.detail(),
        alert.observedAt(),
        alert.updatedAt(),
        districtCode,
        districtName);
  }

  private static SourceStatus inpeStatus(SourceRun run, Instant dataAt) {
    Instant updated = dataAt != null ? dataAt : finished(run);
    if (run == null && dataAt == null) {
      return new SourceStatus(
          "inpe",
          "INPE Queimadas",
          "unavailable",
          "Ainda não houve coleta do CSV diário de focos.",
          null);
    }
    if (run != null && !"succeeded".equals(run.status()) && dataAt == null) {
      return new SourceStatus("inpe", "INPE Queimadas", "unavailable", failure(run), updated);
    }
    String detail =
        run != null && !"succeeded".equals(run.status())
            ? "Última coleta falhou. Os focos abaixo são do último lote gravado."
            : "Focos diários do INPE dentro de cada distrito, últimos 7 dias. Lista vazia significa arquivo lido e nenhum foco.";
    return new SourceStatus("inpe", "INPE Queimadas", "available", detail, updated);
  }

  private static SourceStatus inmetStatus(SourceRun run, List<StoredAlert> alerts) {
    Instant updated = latest(alerts);
    if (updated == null) {
      updated = finished(run);
    }
    if ((run == null || !"succeeded".equals(run.status())) && alerts.isEmpty()) {
      String detail =
          run == null
              ? "A coleta dos avisos públicos ainda não rodou."
              : "Indisponível. " + failure(run);
      return new SourceStatus("inmet", "INMET", "unavailable", detail, updated);
    }
    String detail =
        "Avisos públicos do INMET (apiprevmet3.inmet.gov.br/avisos/ativos) que citam o município 3550308. Sem token.";
    if (run != null && !"succeeded".equals(run.status())) {
      detail = "Última coleta falhou. Os avisos abaixo são do último lote gravado.";
    }
    return new SourceStatus("inmet", "INMET", "available", detail, updated);
  }

  private static SourceStatus cemadenStatus(SourceRun run, List<StoredAlert> alerts) {
    if (!alerts.isEmpty() && run != null && "succeeded".equals(run.status())) {
      return new SourceStatus(
          "cemaden", "CEMADEN", "available", "Lote gravado da PED.", latest(alerts));
    }
    return new SourceStatus("cemaden", "CEMADEN", "unavailable", CEMADEN_DETAIL, null);
  }

  private static Instant finished(SourceRun run) {
    return run == null ? null : run.finishedAt();
  }

  private static Instant latest(List<StoredAlert> alerts) {
    Instant latest = null;
    for (StoredAlert alert : alerts) {
      if (latest == null || alert.updatedAt().isAfter(latest)) {
        latest = alert.updatedAt();
      }
    }
    return latest;
  }

  private static String failure(SourceRun run) {
    if (run.error() == null || run.error().isBlank()) {
      return "A última coleta falhou.";
    }
    return run.error();
  }
}
