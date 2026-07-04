package edu.upc.ciberdefensa.repository;

import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.SecurityEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.List;

public interface SecurityEventRepository extends JpaRepository<SecurityEvent, Long> {
    long countByUsernameAndEventTypeAndTimestampAfter(String username, String eventType, LocalDateTime timestamp);
    long countBySeverity(Severity severity);
    long countByTimestampBetween(LocalDateTime start, LocalDateTime end);
    List<SecurityEvent> findTop10ByOrderByTimestampDesc();
    List<SecurityEvent> findTop8BySeverityOrderByTimestampDesc(Severity severity);
    List<SecurityEvent> findByTimestampBetweenOrderByTimestampAsc(LocalDateTime start, LocalDateTime end);

    @Query("select e.severity, count(e) from SecurityEvent e group by e.severity")
    List<Object[]> countBySeverityGrouped();
}
