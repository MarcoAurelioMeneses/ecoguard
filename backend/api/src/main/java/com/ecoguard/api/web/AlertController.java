package com.ecoguard.api.web;

import com.ecoguard.application.AlertReadModel;
import com.ecoguard.application.AlertReadModel.AlertFeed;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AlertController {
  private final AlertReadModel alerts;

  public AlertController(AlertReadModel alerts) {
    this.alerts = alerts;
  }

  @GetMapping("/alerts")
  public AlertFeed list() {
    return alerts.feed();
  }
}
