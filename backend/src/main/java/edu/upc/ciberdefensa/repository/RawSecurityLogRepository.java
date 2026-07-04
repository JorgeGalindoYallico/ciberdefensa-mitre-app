package edu.upc.ciberdefensa.repository;

import edu.upc.ciberdefensa.domain.model.RawSecurityLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RawSecurityLogRepository extends JpaRepository<RawSecurityLog, Long> {
    List<RawSecurityLog> findTop80ByOrderByIngestedAtDesc();
}
