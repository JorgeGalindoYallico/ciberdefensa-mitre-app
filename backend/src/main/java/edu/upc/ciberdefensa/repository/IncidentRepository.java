package edu.upc.ciberdefensa.repository;

import edu.upc.ciberdefensa.domain.enums.IncidentStatus;
import edu.upc.ciberdefensa.domain.model.Incident;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface IncidentRepository extends JpaRepository<Incident, Long> {
    long countByStatus(IncidentStatus status);
    List<Incident> findTop20ByOrderByOpenedAtDesc();

    @Query("select i.status, count(i) from Incident i group by i.status")
    List<Object[]> countByStatusGrouped();
}
