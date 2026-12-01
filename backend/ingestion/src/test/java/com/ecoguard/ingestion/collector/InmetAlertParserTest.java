package com.ecoguard.ingestion.collector;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.ecoguard.domain.ingestion.Records.PublicAlert;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class InmetAlertParserTest {
  @Test
  void keepsOnlySaoPauloAndMapsSeverity() {
    String json =
        """
        {
          "hoje": [
            {
              "codigo": "urn:sp",
              "descricao": "Chuvas Intensas",
              "severidade": "Perigo",
              "inicio": "2026-12-01 09:16",
              "fim": "2026-12-01 23:59",
              "encerrado": false,
              "municipios": "São Paulo - SP (3550308)",
              "geocodes": "3550308,3500000"
            },
            {
              "codigo": "urn:other",
              "descricao": "Ventos",
              "severidade": "Perigo Potencial",
              "inicio": "2026-12-01 10:00",
              "fim": "2026-12-01 12:00",
              "geocodes": "3100104"
            }
          ],
          "futuro": [
            {
              "id": 9,
              "descricao": "Tempestade",
              "severidade": "Grande Perigo",
              "inicio": "2026-12-02 00:00",
              "fim": "2026-12-02 06:00",
              "geocodes": "3550308"
            },
            {
              "codigo": "urn:closed",
              "descricao": "Fim",
              "severidade": "Perigo",
              "inicio": "2026-12-01 01:00",
              "fim": "2026-12-01 02:00",
              "encerrado": true,
              "municipios": "São Paulo - SP (3550308)"
            }
          ]
        }
        """;

    List<PublicAlert> alerts =
        InmetAlertParser.saoPaulo(json, Instant.parse("2026-12-01T12:00:00Z"));

    assertEquals(2, alerts.size());
    assertEquals("urn:sp", alerts.get(0).externalId());
    assertEquals("alto", alerts.get(0).severity());
    assertEquals("Chuvas Intensas", alerts.get(0).title());
    assertEquals("inmet", alerts.get(0).source());
    assertTrue(alerts.get(0).detail().contains("3550308"));
    assertEquals("9", alerts.get(1).externalId());
    assertEquals("critico", alerts.get(1).severity());
    assertEquals("moderado", InmetAlertParser.severity("Perigo Potencial"));
  }
}
