package com.ecoguard.ingestion.collector;

import com.ecoguard.domain.ingestion.Records.PublicAlert;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Keeps INMET warnings that name the municipality of São Paulo (IBGE 3550308). */
public final class InmetAlertParser {
  static final String SAO_PAULO = "3550308";
  private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");
  private static final DateTimeFormatter CIVIL = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
  private static final ObjectMapper JSON = new ObjectMapper();

  private InmetAlertParser() {}

  public static List<PublicAlert> saoPaulo(String body, Instant extractedAt) {
    JsonNode root = read(body);
    Map<String, PublicAlert> byId = new LinkedHashMap<>();
    for (String bucket : List.of("hoje", "futuro")) {
      JsonNode list = root.get(bucket);
      if (list == null || list.isNull()) {
        continue;
      }
      if (!list.isArray()) {
        throw new IllegalStateException("INMET alerts field " + bucket + " is not a list");
      }
      for (JsonNode item : list) {
        if (item.path("encerrado").asBoolean(false) || !coversSaoPaulo(item)) {
          continue;
        }
        PublicAlert alert = toAlert(item, extractedAt);
        byId.put(alert.externalId(), alert);
      }
    }
    return List.copyOf(byId.values());
  }

  static String severity(String raw) {
    String value = raw == null ? "" : raw.toLowerCase(Locale.ROOT);
    if (value.contains("grande")) {
      return "critico";
    }
    if (value.contains("potencial")) {
      return "moderado";
    }
    if (value.contains("perigo")) {
      return "alto";
    }
    return "info";
  }

  private static JsonNode read(String body) {
    if (body == null || body.isBlank()) {
      throw new IllegalStateException("INMET alerts payload was empty");
    }
    try {
      JsonNode root = JSON.readTree(body);
      if (root == null || !root.isObject()) {
        throw new IllegalStateException("INMET alerts payload is not an object");
      }
      return root;
    } catch (IllegalStateException ex) {
      throw ex;
    } catch (Exception ex) {
      throw new IllegalStateException("INMET alerts payload is not JSON", ex);
    }
  }

  private static boolean coversSaoPaulo(JsonNode item) {
    if (item.path("municipios").asText("").contains("(" + SAO_PAULO + ")")) {
      return true;
    }
    for (String code : item.path("geocodes").asText("").split(",")) {
      if (SAO_PAULO.equals(code.trim())) {
        return true;
      }
    }
    return false;
  }

  private static PublicAlert toAlert(JsonNode item, Instant extractedAt) {
    String id = item.path("codigo").asText("").trim();
    if (id.isEmpty()) {
      id = item.path("id").asText("").trim();
    }
    if (id.isEmpty()) {
      throw new IllegalStateException("INMET alert has no id");
    }
    String description = item.path("descricao").asText("").trim();
    String rawSeverity = item.path("severidade").asText("").trim();
    Instant starts = civil(item.path("inicio").asText(""));
    String endText = item.path("fim").asText("").trim();
    Instant ends = endText.isEmpty() ? null : civil(endText);
    String title = description.isEmpty() ? "Aviso INMET" : description;
    String detail =
        "Aviso INMET"
            + (rawSeverity.isEmpty() ? "" : " (" + rawSeverity + ")")
            + ". Vigência "
            + item.path("inicio").asText("sem início")
            + " a "
            + item.path("fim").asText("sem fim")
            + ". Município de São Paulo (3550308).";
    return new PublicAlert(
        "inmet", id, severity(rawSeverity), title, detail, starts, ends, extractedAt);
  }

  private static Instant civil(String value) {
    if (value == null || value.isBlank()) {
      throw new IllegalStateException("INMET alert has no timestamp");
    }
    String trimmed = value.trim();
    if (trimmed.length() < 16) {
      throw new IllegalStateException("INMET timestamp is not yyyy-MM-dd HH:mm");
    }
    LocalDateTime local = LocalDateTime.parse(trimmed.substring(0, 16), CIVIL);
    return local.atZone(ZONE).toInstant();
  }
}
