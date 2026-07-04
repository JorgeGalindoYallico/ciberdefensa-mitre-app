package edu.upc.ciberdefensa.repository;

import edu.upc.ciberdefensa.domain.model.MitreTechnique;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MitreTechniqueRepository extends JpaRepository<MitreTechnique, Long> {
    Optional<MitreTechnique> findByTechniqueId(String techniqueId);
    List<MitreTechnique> findByActiveTrueOrderByTacticNameAscTechniqueNameAsc();
}
