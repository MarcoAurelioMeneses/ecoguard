package com.ecoguard.domain.risk;

/** Severity of an INPE hotspot count inside one district. Zero is not an alert. */
public final class FireAlerts {
  private FireAlerts() {}

  public static String severity(int hotspotCount) {
    if (hotspotCount >= 5) {
      return "critico";
    }
    if (hotspotCount >= 2) {
      return "alto";
    }
    if (hotspotCount == 1) {
      return "moderado";
    }
    throw new IllegalArgumentException("hotspot count must be at least 1");
  }
}
