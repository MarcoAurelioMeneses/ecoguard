package com.ecoguard.ingestion.collector;

import com.ecoguard.domain.ingestion.Records.Extraction;
import com.ecoguard.domain.ingestion.Records.PublicAlert;
import com.ecoguard.domain.port.Ports.SourcePort;
import java.time.Instant;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** Public INMET warnings. No token. A failure must not stop the rest of the backfill. */
@Component
public class InmetAlertCollector implements SourcePort {
  private final RestClient http;
  private final String url;

  public InmetAlertCollector(RestClient http, @Value("${ecoguard.alerts.inmet-url}") String url) {
    this.http = http;
    this.url = url;
  }

  @Override
  public String sourceName() {
    return "inmet-alerts";
  }

  @Override
  public Extraction extract(Instant extractedAt) {
    String body = HttpFetch.get(http, url, String.class);
    List<PublicAlert> alerts = InmetAlertParser.saoPaulo(body, extractedAt);
    return new Extraction(
        sourceName(),
        List.of(),
        List.of(),
        List.of(),
        List.of(),
        List.of(),
        List.of(),
        List.of(),
        alerts);
  }
}
