package com.ecoguard.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.StandardEnvironment;

class BlankOpenAiKeyTest {
  @Test
  void emptyEnvVarUsesThePlaceholderSoStartupDoesNotRequireAKey() {
    StandardEnvironment environment = environment(Map.of("OPENAI_API_KEY", ""));
    new BlankOpenAiKey().postProcessEnvironment(environment, new SpringApplication());
    assertEquals(BlankOpenAiKey.PLACEHOLDER, environment.getProperty("spring.ai.openai.api-key"));
  }

  @Test
  void missingEnvVarUsesTheSamePlaceholder() {
    StandardEnvironment environment = environment(Map.of());
    new BlankOpenAiKey().postProcessEnvironment(environment, new SpringApplication());
    assertEquals(BlankOpenAiKey.PLACEHOLDER, environment.getProperty("spring.ai.openai.api-key"));
  }

  @Test
  void aRealKeyIsNotReplaced() {
    StandardEnvironment environment = environment(Map.of("OPENAI_API_KEY", "sk-test"));
    new BlankOpenAiKey().postProcessEnvironment(environment, new SpringApplication());
    assertNull(environment.getProperty("spring.ai.openai.api-key"));
    assertEquals("sk-test", environment.getProperty("OPENAI_API_KEY"));
  }

  private static StandardEnvironment environment(Map<String, Object> values) {
    StandardEnvironment environment = new StandardEnvironment();
    if (!values.isEmpty()) {
      environment.getPropertySources().addFirst(new MapPropertySource("test", values));
    }
    return environment;
  }
}
