package com.ecoguard.domain.risk;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class FireAlertsTest {
  @Test
  void severityFollowsTheCount() {
    assertEquals("moderado", FireAlerts.severity(1));
    assertEquals("alto", FireAlerts.severity(4));
    assertEquals("critico", FireAlerts.severity(5));
  }

  @Test
  void zeroIsNotAnAlert() {
    assertThrows(IllegalArgumentException.class, () -> FireAlerts.severity(0));
  }
}
