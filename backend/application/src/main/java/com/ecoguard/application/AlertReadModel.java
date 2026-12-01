package com.ecoguard.application;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Read port for the alerts screen. JDBC stays in the API adapter. */
public interface AlertReadModel {
  AlertFeed feed();

  record SourceRun(String status, Instant finishedAt, String error) {}

  record FireCount(
      String districtCode, String districtName, LocalDate date, int count, Instant extractedAt) {}

  record StoredAlert(
      String source,
      String severity,
      String title,
      String detail,
      Instant observedAt,
      Instant updatedAt) {}

  record SourceStatus(String id, String label, String status, String detail, Instant updatedAt) {}

  record AlertItem(
      String source,
      String severity,
      String title,
      String detail,
      Instant observedAt,
      Instant updatedAt,
      String districtCode,
      String districtName) {}

  record AlertFeed(List<SourceStatus> sources, List<AlertItem> items) {}
}
