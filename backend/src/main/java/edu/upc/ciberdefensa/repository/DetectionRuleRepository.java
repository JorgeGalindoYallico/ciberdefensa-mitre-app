package edu.upc.ciberdefensa.repository;

import edu.upc.ciberdefensa.domain.model.DetectionRule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DetectionRuleRepository extends JpaRepository<DetectionRule, Long> {
    List<DetectionRule> findByActiveTrue();
}
