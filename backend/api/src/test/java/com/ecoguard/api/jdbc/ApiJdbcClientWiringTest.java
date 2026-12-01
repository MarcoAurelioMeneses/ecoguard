package com.ecoguard.api.jdbc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotSame;

import com.ecoguard.agent.AgentDataSourceConfiguration;
import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration;
import org.springframework.boot.autoconfigure.jdbc.JdbcClientAutoConfiguration;
import org.springframework.boot.autoconfigure.jdbc.JdbcTemplateAutoConfiguration;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;

class ApiJdbcClientWiringTest {
  private final ApplicationContextRunner runner =
      new ApplicationContextRunner()
          .withConfiguration(
              AutoConfigurations.of(
                  DataSourceAutoConfiguration.class,
                  JdbcTemplateAutoConfiguration.class,
                  JdbcClientAutoConfiguration.class))
          .withUserConfiguration(AgentDataSourceConfiguration.class, ReadModelConfig.class)
          .withPropertyValues(
              "spring.datasource.url=jdbc:postgresql://127.0.0.1:1/ecoguard",
              "spring.datasource.username=ecoguard",
              "spring.datasource.password=ecoguard",
              "spring.datasource.hikari.initialization-fail-timeout=-1",
              "ecoguard.agent.jdbc-url=jdbc:postgresql://127.0.0.1:1/ecoguard",
              "ecoguard.agent.username=ecoguard_agent",
              "ecoguard.agent.password=ecoguard_agent");

  @Test
  void unqualifiedJdbcClientIsTheApiLoginNotTheAgent() {
    runner.run(
        context -> {
          JdbcClient injected = context.getBean(ReadModelConfig.ReadModelProbe.class).jdbc();
          JdbcClient agent = context.getBean("agentJdbc", JdbcClient.class);
          assertNotSame(agent, injected);
          assertEquals("ecoguard", context.getBean(HikariDataSource.class).getUsername());
          assertEquals(injected, context.getBean(JdbcClient.class));
        });
  }

  @Configuration
  static class ReadModelConfig {
    @Bean
    ReadModelProbe readModelProbe(JdbcClient jdbc) {
      return new ReadModelProbe(jdbc);
    }

    record ReadModelProbe(JdbcClient jdbc) {}
  }
}
