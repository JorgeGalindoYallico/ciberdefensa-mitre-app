package edu.upc.ciberdefensa.repository;

import edu.upc.ciberdefensa.domain.enums.AssetStatus;
import edu.upc.ciberdefensa.domain.model.Asset;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AssetRepository extends JpaRepository<Asset, Long> {
    Optional<Asset> findByCode(String code);
    List<Asset> findByStatus(AssetStatus status);
}
