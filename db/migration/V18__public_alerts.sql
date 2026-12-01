-- Public warnings the ingestion job managed to read. CEMADEN stays empty while its
-- platform requires a token. INPE hotspot counts stay in staging.district_fire_daily.

CREATE TABLE IF NOT EXISTS staging.public_alerts (
  source text NOT NULL,
  external_id text NOT NULL,
  severity text NOT NULL,
  title text NOT NULL,
  detail text NOT NULL,
  observed_at timestamptz NOT NULL,
  ends_at timestamptz,
  extracted_at timestamptz NOT NULL,
  PRIMARY KEY (source, external_id),
  CONSTRAINT public_alerts_source CHECK (source IN ('inmet', 'cemaden')),
  CONSTRAINT public_alerts_severity CHECK (severity IN ('info', 'moderado', 'alto', 'critico'))
);

COMMENT ON TABLE staging.public_alerts IS
  'Active public alerts for São Paulo municipality. Replaced per source on each successful pull.';

GRANT SELECT, INSERT, UPDATE, DELETE ON staging.public_alerts TO ecoguard_ingest;
GRANT SELECT ON staging.public_alerts TO ecoguard_api;

DROP VIEW IF EXISTS agent.public_alerts;
CREATE VIEW agent.public_alerts AS
SELECT source, external_id, severity, title, detail, observed_at, ends_at, extracted_at
FROM staging.public_alerts;

COMMENT ON VIEW agent.public_alerts IS
  'Analyst-readable public alerts. No geometry and no token.';

GRANT SELECT ON agent.public_alerts TO ecoguard_agent;

DROP VIEW IF EXISTS agent.district_risk_scores;
CREATE VIEW agent.district_risk_scores AS
SELECT
  district_code,
  score_date,
  config_key,
  environmental_score,
  health_score,
  social_score,
  overall_score,
  heat_score,
  rain_score,
  dengue_score,
  environmental_coverage,
  health_coverage,
  social_coverage,
  environmental_complete,
  health_complete,
  social_complete,
  grain_note,
  computed_at
FROM marts.district_risk_scores;

GRANT SELECT ON agent.district_risk_scores TO ecoguard_agent;
