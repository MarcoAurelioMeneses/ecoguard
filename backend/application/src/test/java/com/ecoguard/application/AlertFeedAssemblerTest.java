package com.ecoguard.application;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.ecoguard.application.AlertReadModel.AlertFeed;
import com.ecoguard.application.AlertReadModel.FireCount;
import com.ecoguard.application.AlertReadModel.SourceRun;
import com.ecoguard.application.AlertReadModel.StoredAlert;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class AlertFeedAssemblerTest {
  @Test
  void publishesInpeAndLeavesCemadenUnavailable() {
    Instant extracted = Instant.parse("2026-12-01T15:00:00Z");
    AlertFeed feed =
        AlertFeedAssembler.assemble(
            new SourceRun("succeeded", extracted, null),
            extracted,
            List.of(new FireCount("01", "Sé", LocalDate.parse("2026-12-01"), 2, extracted)),
            new SourceRun("failed", extracted, "INMET timed out"),
            List.of(),
            null,
            List.of());

    assertEquals(3, feed.sources().size());
    assertEquals("available", feed.sources().get(0).status());
    assertEquals("unavailable", feed.sources().get(1).status());
    assertTrue(feed.sources().get(1).detail().contains("timed out"));
    assertEquals("unavailable", feed.sources().get(2).status());
    assertTrue(feed.sources().get(2).detail().contains("ECOGUARD_CEMADEN_ALERTS_ENABLED"));
    assertEquals(1, feed.items().size());
    assertEquals("inpe", feed.items().get(0).source());
    assertEquals("alto", feed.items().get(0).severity());
    assertEquals("Sé", feed.items().get(0).districtName());
  }

  @Test
  void inmetSuccessWithNoRowsIsAvailable() {
    Instant finished = Instant.parse("2026-12-01T16:00:00Z");
    AlertFeed feed =
        AlertFeedAssembler.assemble(
            null,
            null,
            List.of(),
            new SourceRun("succeeded", finished, null),
            List.of(),
            null,
            List.of());
    assertEquals("unavailable", feed.sources().get(0).status());
    assertEquals("available", feed.sources().get(1).status());
    assertEquals(finished, feed.sources().get(1).updatedAt());
    assertTrue(feed.items().isEmpty());
  }

  @Test
  void keepsTheLastInmetBatchWhenTheNewPullFails() {
    Instant extracted = Instant.parse("2026-12-01T10:00:00Z");
    StoredAlert stored =
        new StoredAlert("inmet", "moderado", "Tempestade", "detalhe", extracted, extracted);
    AlertFeed feed =
        AlertFeedAssembler.assemble(
            null,
            null,
            List.of(),
            new SourceRun("failed", extracted, "down"),
            List.of(stored),
            null,
            List.of());
    assertEquals("available", feed.sources().get(1).status());
    assertEquals(1, feed.items().size());
    assertEquals("inmet", feed.items().get(0).source());
  }
}
