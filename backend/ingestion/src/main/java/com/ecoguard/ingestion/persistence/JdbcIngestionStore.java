package com.ecoguard.ingestion.persistence;

import com.ecoguard.domain.ingestion.Records;
import com.ecoguard.domain.ingestion.Records.District;
import com.ecoguard.domain.ingestion.Records.InfoDengueAlert;
import com.ecoguard.domain.ingestion.Records.JobRun;
import com.ecoguard.domain.ingestion.Records.OpenMeteoDaily;
import com.ecoguard.domain.ingestion.Records.RawRecord;
import com.ecoguard.domain.port.Ports.IngestionStore;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.postgresql.util.PGobject;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
public class JdbcIngestionStore implements IngestionStore {
  private static final String RAW =
      """
      INSERT INTO raw.source_payloads (source, external_key, payload, payload_sha256, extracted_at)
      VALUES (:source, :external_key, :payload, :payload_sha256, :extracted_at)
      ON CONFLICT (source, external_key) DO UPDATE
      SET payload = EXCLUDED.payload,
          payload_sha256 = EXCLUDED.payload_sha256,
          extracted_at = EXCLUDED.extracted_at,
          loaded_at = now()
      WHERE raw.source_payloads.payload_sha256 IS DISTINCT FROM EXCLUDED.payload_sha256
      """;

  private static final String DENGUE =
      """
      INSERT INTO staging.infodengue_alerts (
        geocode, disease, epi_week_start, epi_year, epi_week, se,
        cases_notified, cases_estimated, cases_estimated_min, cases_estimated_max,
        incidence_per_100k, alert_level, rt, probability_rt_gt1, population,
        municipality_name, model_version, source_record_id, extracted_at)
      VALUES (
        :geocode, :disease, :epi_week_start, :epi_year, :epi_week, :se,
        :cases_notified, :cases_estimated, :cases_estimated_min, :cases_estimated_max,
        :incidence_per_100k, :alert_level, :rt, :probability_rt_gt1, :population,
        :municipality_name, :model_version, :source_record_id, :extracted_at)
      ON CONFLICT (geocode, disease, epi_week_start) DO UPDATE SET
        epi_year = EXCLUDED.epi_year,
        epi_week = EXCLUDED.epi_week,
        se = EXCLUDED.se,
        cases_notified = EXCLUDED.cases_notified,
        cases_estimated = EXCLUDED.cases_estimated,
        cases_estimated_min = EXCLUDED.cases_estimated_min,
        cases_estimated_max = EXCLUDED.cases_estimated_max,
        incidence_per_100k = EXCLUDED.incidence_per_100k,
        alert_level = EXCLUDED.alert_level,
        rt = EXCLUDED.rt,
        probability_rt_gt1 = EXCLUDED.probability_rt_gt1,
        population = EXCLUDED.population,
        municipality_name = EXCLUDED.municipality_name,
        model_version = EXCLUDED.model_version,
        source_record_id = EXCLUDED.source_record_id,
        extracted_at = EXCLUDED.extracted_at,
        loaded_at = now()
      """;

  private static final String WEATHER =
      """
      INSERT INTO staging.open_meteo_daily (
        location_id, forecast_date, requested_latitude, requested_longitude,
        grid_latitude, grid_longitude, elevation_m, timezone, utc_offset_seconds,
        weather_code, temperature_max_c, temperature_min_c, precipitation_sum_mm,
        precipitation_hours, wind_speed_max_kmh, extracted_at, geom)
      VALUES (
        :location_id, :forecast_date, :requested_latitude, :requested_longitude,
        :grid_latitude, :grid_longitude, :elevation_m, :timezone, :utc_offset_seconds,
        :weather_code, :temperature_max_c, :temperature_min_c, :precipitation_sum_mm,
        :precipitation_hours, :wind_speed_max_kmh, :extracted_at,
        ST_SetSRID(ST_MakePoint(:grid_longitude, :grid_latitude), 4326))
      ON CONFLICT (location_id, forecast_date) DO UPDATE SET
        requested_latitude = EXCLUDED.requested_latitude,
        requested_longitude = EXCLUDED.requested_longitude,
        grid_latitude = EXCLUDED.grid_latitude,
        grid_longitude = EXCLUDED.grid_longitude,
        elevation_m = EXCLUDED.elevation_m,
        timezone = EXCLUDED.timezone,
        utc_offset_seconds = EXCLUDED.utc_offset_seconds,
        weather_code = EXCLUDED.weather_code,
        temperature_max_c = EXCLUDED.temperature_max_c,
        temperature_min_c = EXCLUDED.temperature_min_c,
        precipitation_sum_mm = EXCLUDED.precipitation_sum_mm,
        precipitation_hours = EXCLUDED.precipitation_hours,
        wind_speed_max_kmh = EXCLUDED.wind_speed_max_kmh,
        extracted_at = EXCLUDED.extracted_at,
        geom = EXCLUDED.geom,
        loaded_at = now()
      """;

  private static final String DISTRICT =
      """
      INSERT INTO marts.districts (
        district_code, name, abbreviation, subprefecture_id, area_km2, geom, source, source_updated_at)
      VALUES (
        :district_code, :name, :abbreviation, :subprefecture_id, :area_km2,
        ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_Transform(ST_SetSRID(ST_GeomFromText(:wkt), :srid), 4326)), 3)),
        :source, :source_updated_at)
      ON CONFLICT (district_code) DO UPDATE SET
        name = EXCLUDED.name,
        abbreviation = EXCLUDED.abbreviation,
        subprefecture_id = EXCLUDED.subprefecture_id,
        area_km2 = EXCLUDED.area_km2,
        geom = EXCLUDED.geom,
        source = EXCLUDED.source,
        source_updated_at = EXCLUDED.source_updated_at,
        loaded_at = now()
      """;

  private static final String RUN =
      """
      INSERT INTO ops.job_runs (
        run_id, source, status, started_at, finished_at,
        extracted_count, raw_upserted_count, staging_upserted_count, error)
      VALUES (
        :run_id, :source, :status, :started_at, :finished_at,
        :extracted_count, :raw_upserted_count, :staging_upserted_count, :error)
      """;

  private final JdbcClient jdbc;

  public JdbcIngestionStore(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  public int upsertRaw(List<RawRecord> records) {
    int written = 0;
    for (RawRecord record : records) {
      written +=
          jdbc.sql(RAW)
              .param("source", record.source())
              .param("external_key", record.externalKey())
              .param("payload", jsonb(PayloadHasher.json(record.payload())))
              .param("payload_sha256", PayloadHasher.sha256(record.payload()))
              .param("extracted_at", timestamp(record.extractedAt()))
              .update();
    }
    return written;
  }

  @Override
  public int upsertInfoDengue(List<InfoDengueAlert> rows) {
    int written = 0;
    for (InfoDengueAlert row : rows) {
      written +=
          jdbc.sql(DENGUE)
              .param("geocode", row.geocode())
              .param("disease", row.disease())
              .param("epi_week_start", row.epiWeekStart())
              .param("epi_year", row.epiYear())
              .param("epi_week", row.epiWeek())
              .param("se", row.se())
              .param("cases_notified", row.casesNotified())
              .param("cases_estimated", row.casesEstimated())
              .param("cases_estimated_min", row.casesEstimatedMin())
              .param("cases_estimated_max", row.casesEstimatedMax())
              .param("incidence_per_100k", row.incidencePer100k())
              .param("alert_level", row.alertLevel())
              .param("rt", row.rt())
              .param("probability_rt_gt1", row.probabilityRtGt1())
              .param("population", row.population())
              .param("municipality_name", row.municipalityName())
              .param("model_version", row.modelVersion())
              .param("source_record_id", row.sourceRecordId())
              .param("extracted_at", timestamp(row.extractedAt()))
              .update();
    }
    return written;
  }

  @Override
  public int upsertOpenMeteo(List<OpenMeteoDaily> rows) {
    int written = 0;
    for (OpenMeteoDaily row : rows) {
      written +=
          jdbc.sql(WEATHER)
              .param("location_id", row.locationId())
              .param("forecast_date", row.forecastDate())
              .param("requested_latitude", row.requestedLatitude())
              .param("requested_longitude", row.requestedLongitude())
              .param("grid_latitude", row.gridLatitude())
              .param("grid_longitude", row.gridLongitude())
              .param("elevation_m", row.elevationMeters())
              .param("timezone", row.timezone())
              .param("utc_offset_seconds", row.utcOffsetSeconds())
              .param("weather_code", row.weatherCode())
              .param("temperature_max_c", row.temperatureMaxC())
              .param("temperature_min_c", row.temperatureMinC())
              .param("precipitation_sum_mm", row.precipitationSumMm())
              .param("precipitation_hours", row.precipitationHours())
              .param("wind_speed_max_kmh", row.windSpeedMaxKmh())
              .param("extracted_at", timestamp(row.extractedAt()))
              .update();
    }
    return written;
  }

  @Override
  public int upsertDistricts(List<District> districts) {
    int written = 0;
    for (District district : districts) {
      written +=
          jdbc.sql(DISTRICT)
              .param("district_code", district.code())
              .param("name", district.name())
              .param("abbreviation", district.abbreviation())
              .param("subprefecture_id", district.subprefectureId())
              .param("area_km2", district.areaKm2())
              .param("wkt", district.wkt())
              .param("srid", district.sourceSrid())
              .param("source", District.OFFICIAL_SOURCE)
              .param("source_updated_at", timestamp(district.sourceUpdatedAt()))
              .update();
    }
    return written;
  }

  @Override
  public int upsertDistrictEnvironment(List<Records.DistrictEnvironmentDay> rows) {
    int written = 0;
    for (var row : rows) {
      written +=
          jdbc.sql(
                  """
                  INSERT INTO staging.district_environment_daily (
                    district_code, observation_date, temperature_max_c, precipitation_mm,
                    pm2_5_mean, pm10_mean, ozone_mean, requested_latitude, requested_longitude,
                    source, extracted_at)
                  VALUES (
                    :code, :date, :temp, :rain, :pm25, :pm10, :ozone, :lat, :lon,
                    'open-meteo:forecast+air-quality', :extracted)
                  ON CONFLICT (district_code, observation_date) DO UPDATE SET
                    temperature_max_c = EXCLUDED.temperature_max_c,
                    precipitation_mm = EXCLUDED.precipitation_mm,
                    pm2_5_mean = EXCLUDED.pm2_5_mean,
                    pm10_mean = EXCLUDED.pm10_mean,
                    ozone_mean = EXCLUDED.ozone_mean,
                    extracted_at = EXCLUDED.extracted_at
                  """)
              .param("code", row.districtCode())
              .param("date", java.sql.Date.valueOf(row.date()))
              .param("temp", row.temperatureMaxC())
              .param("rain", row.precipitationMm())
              .param("pm25", row.pm25Mean())
              .param("pm10", row.pm10Mean())
              .param("ozone", row.ozoneMean())
              .param("lat", row.latitude())
              .param("lon", row.longitude())
              .param("extracted", timestamp(row.extractedAt()))
              .update();
    }
    return written;
  }

  @Override
  public int upsertFires(List<Records.FireDay> days) {
    int written = 0;
    for (var day : days) {
      jdbc.sql(
              "CREATE TEMP TABLE IF NOT EXISTS fire_points (lat double precision, lon double precision)")
          .update();
      jdbc.sql("TRUNCATE fire_points").update();
      for (var point : day.hotspots()) {
        jdbc.sql("INSERT INTO fire_points (lat, lon) VALUES (:lat, :lon)")
            .param("lat", point.latitude())
            .param("lon", point.longitude())
            .update();
      }
      written +=
          jdbc.sql(
                  """
                  INSERT INTO staging.district_fire_daily (
                    district_code, observation_date, hotspot_count, source, extracted_at)
                  SELECT d.district_code, :date, count(p.lat)::int,
                         'inpe:csv:diario:Brasil', :extracted
                  FROM marts.districts d
                  LEFT JOIN fire_points p
                    ON ST_Within(ST_SetSRID(ST_MakePoint(p.lon, p.lat), 4326), d.geom)
                  GROUP BY d.district_code
                  ON CONFLICT (district_code, observation_date) DO UPDATE SET
                    hotspot_count = EXCLUDED.hotspot_count,
                    extracted_at = EXCLUDED.extracted_at
                  """)
              .param("date", java.sql.Date.valueOf(day.date()))
              .param("extracted", timestamp(day.extractedAt()))
              .update();
    }
    return written;
  }

  @Override
  public int upsertCensus(List<Records.CensusDistrict> rows) {
    int written = 0;
    for (var row : rows) {
      written +=
          jdbc.sql(
                  """
                  INSERT INTO staging.district_census (
                    district_code, ibge_district_code, district_name, population, area_km2,
                    occupied_households, sewage_network_households, reference_year, source, extracted_at)
                  VALUES (
                    :code, :ibge, :name, :population, :area, :occupied, :sewage, 2022,
                    'ibge:censo2022:agregados-por-distrito', :extracted)
                  ON CONFLICT (district_code) DO UPDATE SET
                    population = EXCLUDED.population,
                    area_km2 = EXCLUDED.area_km2,
                    occupied_households = EXCLUDED.occupied_households,
                    sewage_network_households = EXCLUDED.sewage_network_households,
                    extracted_at = EXCLUDED.extracted_at
                  """)
              .param("code", row.districtCode())
              .param("ibge", row.ibgeCode())
              .param("name", row.name())
              .param("population", row.population())
              .param("area", row.areaKm2())
              .param("occupied", row.occupiedHouseholds())
              .param("sewage", row.sewageNetworkHouseholds())
              .param("extracted", timestamp(row.extractedAt()))
              .update();
    }
    return written;
  }

  @Override
  public int replacePublicAlerts(String source, List<Records.PublicAlert> alerts) {
    jdbc.sql("DELETE FROM staging.public_alerts WHERE source = :source")
        .param("source", source)
        .update();
    int written = 0;
    for (var row : alerts) {
      written +=
          jdbc.sql(
                  """
                  INSERT INTO staging.public_alerts (
                    source, external_id, severity, title, detail, observed_at, ends_at, extracted_at)
                  VALUES (
                    :source, :id, :severity, :title, :detail, :observed, :ends, :extracted)
                  """)
              .param("source", row.source())
              .param("id", row.externalId())
              .param("severity", row.severity())
              .param("title", row.title())
              .param("detail", row.detail())
              .param("observed", timestamp(row.observedAt()))
              .param("ends", timestamp(row.endsAt()))
              .param("extracted", timestamp(row.extractedAt()))
              .update();
    }
    return written;
  }

  @Override
  public Map<String, String> districtCodesByNormalizedName() {
    Map<String, String> codes = new java.util.HashMap<>();
    jdbc.sql("SELECT district_code, name FROM marts.districts")
        .query(
            (rs, row) -> {
              codes.put(
                  com.ecoguard.domain.ingestion.CensusNames.normalize(rs.getString("name")),
                  rs.getString("district_code"));
              return null;
            })
        .list();
    return codes;
  }

  @Override
  public void recordRun(JobRun run) {
    jdbc.sql(RUN)
        .param("run_id", run.runId())
        .param("source", run.source())
        .param("status", run.status())
        .param("started_at", timestamp(run.startedAt()))
        .param("finished_at", timestamp(run.finishedAt()))
        .param("extracted_count", run.extractedCount())
        .param("raw_upserted_count", run.rawUpsertedCount())
        .param("staging_upserted_count", run.stagingUpsertedCount())
        .param("error", run.error())
        .update();
  }

  private static Timestamp timestamp(Instant instant) {
    return instant == null ? null : Timestamp.from(instant);
  }

  private static PGobject jsonb(String json) {
    try {
      PGobject value = new PGobject();
      value.setType("jsonb");
      value.setValue(json);
      return value;
    } catch (SQLException ex) {
      throw new IllegalArgumentException("payload is not jsonb", ex);
    }
  }
}
