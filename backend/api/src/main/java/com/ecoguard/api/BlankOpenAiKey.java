package com.ecoguard.api;

import java.util.Map;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

/**
 * An empty {@code OPENAI_API_KEY} is set, so {@code ${OPENAI_API_KEY:local-not-configured}} does
 * not apply and Spring AI refuses to start. Put the placeholder back. {@code
 * ecoguard.openai.api-key} stays blank, so the analyst bean remains the degraded one.
 */
public class BlankOpenAiKey implements EnvironmentPostProcessor {
  static final String PLACEHOLDER = "local-not-configured";

  @Override
  public void postProcessEnvironment(
      ConfigurableEnvironment environment, SpringApplication application) {
    String key = environment.getProperty("OPENAI_API_KEY");
    if (key != null && !key.isBlank()) {
      return;
    }
    environment
        .getPropertySources()
        .addFirst(
            new MapPropertySource(
                "blank-openai-api-key", Map.of("spring.ai.openai.api-key", PLACEHOLDER)));
  }
}
