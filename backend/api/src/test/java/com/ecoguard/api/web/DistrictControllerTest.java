package com.ecoguard.api.web;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ecoguard.api.security.ApiSecurity;
import com.ecoguard.application.DistrictReadModel;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(DistrictController.class)
@Import(ApiSecurity.class)
class DistrictControllerTest {
  @Autowired MockMvc mvc;

  @MockitoBean DistrictReadModel districts;

  @Test
  void listsDistrictsAsGeoJson() throws Exception {
    when(districts.list(null))
        .thenReturn(
            List.of(
                new DistrictReadModel.DistrictView(
                    "67",
                    "RIO PEQUENO",
                    "RPE",
                    21,
                    9.6,
                    "{\"type\":\"Polygon\",\"coordinates\":[]}",
                    "geosampa:wfs:geoportal:distrito_municipal",
                    Instant.parse("2026-10-27T22:04:13.456Z"),
                    null)));
    mvc.perform(get("/districts"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.type").value("FeatureCollection"))
        .andExpect(jsonPath("$.features[0].properties.code").value("67"))
        .andExpect(jsonPath("$.features[0].geometry.type").value("Polygon"));
  }

  @Test
  void historyPassesTheDistrictCode() throws Exception {
    when(districts.history("1"))
        .thenReturn(
            List.of(
                new DistrictReadModel.DayScore(
                    java.time.LocalDate.parse("2026-12-01"),
                    new BigDecimal("21.48"),
                    null,
                    new BigDecimal("28.05"),
                    null)));
    mvc.perform(get("/districts/1/history"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].scoreDate").value("2026-12-01"))
        .andExpect(jsonPath("$[0].environmental").value(21.48))
        .andExpect(jsonPath("$[0].social").value(28.05));
  }

  @Test
  void datedListIsForwarded() throws Exception {
    when(districts.list(java.time.LocalDate.parse("2026-11-15"))).thenReturn(List.of());
    mvc.perform(get("/districts").param("on", "2026-11-15"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.features").isEmpty());
  }

  @Test
  void missingDistrictIs404() throws Exception {
    when(districts.find("0")).thenReturn(Optional.empty());
    mvc.perform(get("/districts/0")).andExpect(status().isNotFound());
  }

  @Test
  void riskConfigIsTheConfirmedRow() throws Exception {
    when(districts.riskConfig())
        .thenReturn(
            new DistrictReadModel.RiskConfigView(
                new BigDecimal("0.400"),
                new BigDecimal("0.350"),
                new BigDecimal("0.250"),
                "confirmed",
                java.time.Instant.parse("2026-11-03T00:00:00Z")));
    mvc.perform(get("/risk-config"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("confirmed"))
        .andExpect(jsonPath("$.environmental").value(0.4));
  }
}
