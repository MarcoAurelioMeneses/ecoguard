package com.ecoguard.agent;

import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

/**
 * The analyst login is a second {@link JdbcClient}. Defining any client suppresses Spring Boot's
 * auto-configured one, so the API client is declared here as {@link Primary} and stays on the
 * application datasource. Read models must not pick up {@code agentJdbc}.
 */
@Configuration
public class AgentDataSourceConfiguration {
  @Bean
  @Primary
  JdbcClient jdbcClient(DataSource dataSource) {
    return JdbcClient.create(dataSource);
  }

  @Bean(name = "agentJdbc")
  JdbcClient agentJdbc(
      @Value("${ecoguard.agent.jdbc-url}") String url,
      @Value("${ecoguard.agent.username}") String username,
      @Value("${ecoguard.agent.password}") String password) {
    return JdbcClient.create(new DriverManagerDataSource(url, username, password));
  }
}
