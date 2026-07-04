package edu.upc.ciberdefensa.repository;

import edu.upc.ciberdefensa.domain.model.FailedAuthLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FailedAuthLogRepository extends JpaRepository<FailedAuthLog, Long> {
    List<FailedAuthLog> findTop50ByOrderByAttemptedAtDesc();
}
