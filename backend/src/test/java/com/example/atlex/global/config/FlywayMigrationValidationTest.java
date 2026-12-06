package com.example.atlex.global.config;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Flyway 마이그레이션(db/migration)을 적용한 뒤 Hibernate ddl-auto: validate 로
 * 모든 JPA 엔티티와 스키마 일치 여부를 자동 검증한다.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:h2:mem:flyway_validation_db;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
    "spring.flyway.enabled=true",
    "spring.flyway.locations=classpath:db/migration",
    "spring.jpa.hibernate.ddl-auto=validate"
})
class FlywayMigrationValidationTest {

    @Autowired
    private Flyway flyway;

    @Test
    @DisplayName("신규 DB에서 Flyway 마이그레이션이 적용되고 Hibernate 엔티티 검증을 통과한다")
    void flywayMigrationsMatchJpaEntities() {
        MigrationInfo[] applied = flyway.info().applied();
        assertThat(applied).hasSizeGreaterThanOrEqualTo(2);
        assertThat(flyway.info().pending()).isEmpty();
    }

    @Test
    @DisplayName("기존 운영 DB(V1 선존재)에서는 baseline-on-migrate 로 V1을 기준점 처리하고 V2부터 증분 적용한다")
    void baselineOnMigrateAppliesIncrementalMigrationsOnExistingDb() throws Exception {
        String url = "jdbc:h2:mem:flyway_baseline_db;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1";
        try (Connection conn = DriverManager.getConnection(url, "sa", "");
            Statement stmt = conn.createStatement()) {
            stmt.execute(
                "CREATE TABLE posts (id BIGINT NOT NULL AUTO_INCREMENT, content TEXT NOT NULL, PRIMARY KEY (id))");
        }

        Flyway baselineFlyway = Flyway.configure()
            .dataSource(url, "sa", "")
            .locations("classpath:db/migration")
            .baselineOnMigrate(true)
            .baselineVersion("1")
            .load();

        var result = baselineFlyway.migrate();
        assertThat(result.migrationsExecuted).isGreaterThanOrEqualTo(1);
        assertThat(baselineFlyway.info().pending()).isEmpty();
    }
}
