package com.ecoguard.ingestion.collector;

import com.ecoguard.domain.ingestion.Records.Extraction;
import com.ecoguard.domain.port.Ports.SourcePort;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Stub. CEMADEN's data platform answers {@code {"Alerta":"O parâmetro token não pode ser vazio!"}}
 * without a token, and there is no stable anonymous alert feed. The flag stays off.
 */
@Component
public class CemadenAlertCollector implements SourcePort {
  private final boolean enabled;

  public CemadenAlertCollector(@Value("${ecoguard.alerts.cemaden-enabled:false}") boolean enabled) {
    this.enabled = enabled;
  }

  @Override
  public String sourceName() {
    return "cemaden-alerts";
  }

  @Override
  public Extraction extract(Instant extractedAt) {
    if (!enabled) {
      throw new IllegalStateException(
          "CEMADEN alerts are disabled (ECOGUARD_CEMADEN_ALERTS_ENABLED=false)");
    }
    throw new IllegalStateException(
        "CEMADEN PED requires a token header. This build does not call a tokened API.");
  }
}
