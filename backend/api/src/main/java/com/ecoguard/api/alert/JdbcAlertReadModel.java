package com.ecoguard.api.alert;

import com.ecoguard.application.AlertFeedAssembler;
import com.ecoguard.application.AlertReadModel;
import com.ecoguard.application.AlertReadModel.FireCount;
import com.ecoguard.application.AlertReadModel.SourceRun;
import com.ecoguard.application.AlertReadModel.StoredAlert;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
public class JdbcAlertReadModel implements AlertReadModel {
  private final JdbcClient jdbc;

  public JdbcAlertReadModel(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  public AlertFeed feed() {
    Map<String, SourceRun> runs = new HashMap<>();
    jdbc.sql(
            """
            SELECT DISTINCT ON (source) source, status, finished_at, left(error, 400) AS error
            FROM ops.job_runs
            WHERE source IN ('inpe-fires', 'inmet-alerts', 'cemaden-alerts')
            ORDER BY source, finished_at DESC
            """)
        .query(
            (rs, row) -> {
              Timestamp finished = rs.getTimestamp("finished_at");
              runs.put(
                  rs.getString("source"),
                  new SourceRun(
                      rs.getString("status"),
                      finished == null ? null : finished.toInstant(),
                      rs.getString("error")));
              return null;
            })
        .list();
    List<Timestamp> inpeStamps =
        jdbc.sql("SELECT max(extracted_at) AS extracted_at FROM staging.district_fire_daily")
            .query((rs, row) -> rs.getTimestamp("extracted_at"))
            .list();
    Instant inpeDataAt =
        inpeStamps.isEmpty() || inpeStamps.get(0) == null ? null : inpeStamps.get(0).toInstant();
    List<FireCount> fires =
        jdbc.sql(
                """
                SELECT f.district_code, d.name, f.observation_date, f.hotspot_count, f.extracted_at
                FROM staging.district_fire_daily f
                JOIN marts.districts d ON d.district_code = f.district_code
                WHERE f.hotspot_count > 0
                  AND f.observation_date >= CURRENT_DATE - 7
                ORDER BY f.observation_date DESC, f.hotspot_count DESC
                LIMIT 50
                """)
            .query(
                (rs, row) ->
                    new FireCount(
                        rs.getString("district_code"),
                        rs.getString("name"),
                        rs.getDate("observation_date").toLocalDate(),
                        rs.getInt("hotspot_count"),
                        rs.getTimestamp("extracted_at").toInstant()))
            .list();
    List<StoredAlert> stored =
        jdbc.sql(
                """
                SELECT source, severity, title, detail, observed_at, extracted_at
                FROM staging.public_alerts
                ORDER BY observed_at DESC
                LIMIT 50
                """)
            .query(
                (rs, row) ->
                    new StoredAlert(
                        rs.getString("source"),
                        rs.getString("severity"),
                        rs.getString("title"),
                        rs.getString("detail"),
                        rs.getTimestamp("observed_at").toInstant(),
                        rs.getTimestamp("extracted_at").toInstant()))
            .list();
    List<StoredAlert> inmet = new ArrayList<>();
    List<StoredAlert> cemaden = new ArrayList<>();
    for (StoredAlert alert : stored) {
      if ("cemaden".equals(alert.source())) {
        cemaden.add(alert);
      } else if ("inmet".equals(alert.source())) {
        inmet.add(alert);
      }
    }
    return AlertFeedAssembler.assemble(
        runs.get("inpe-fires"),
        inpeDataAt,
        fires,
        runs.get("inmet-alerts"),
        inmet,
        runs.get("cemaden-alerts"),
        cemaden);
  }
}
