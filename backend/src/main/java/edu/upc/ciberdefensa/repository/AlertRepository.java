package edu.upc.ciberdefensa.repository;

import edu.upc.ciberdefensa.domain.enums.AlertStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.Alert;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface AlertRepository extends JpaRepository<Alert, Long> {
    long countByStatus(AlertStatus status);
    long countBySeverityAndStatus(Severity severity, AlertStatus status);
    List<Alert> findTop20ByOrderByCreatedAtDesc();

    @Query("select a.severity, count(a) from Alert a group by a.severity")
    List<Object[]> countBySeverity();

    @Query("select coalesce(m.techniqueName, 'Sin técnica'), count(a) from Alert a left join a.mitreTechnique m group by m.techniqueName order by count(a) desc")
    List<Object[]> countByTechnique();
}
