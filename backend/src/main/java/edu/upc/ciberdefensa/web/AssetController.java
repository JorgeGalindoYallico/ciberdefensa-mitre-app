package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.enums.AssetCriticality;
import edu.upc.ciberdefensa.domain.enums.AssetStatus;
import edu.upc.ciberdefensa.domain.model.Asset;
import edu.upc.ciberdefensa.repository.AssetRepository;
import edu.upc.ciberdefensa.service.ResourceNotFoundException;
import edu.upc.ciberdefensa.web.dto.AssetRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/assets")
public class AssetController {
    private final AssetRepository assetRepository;

    public AssetController(AssetRepository assetRepository) {
        this.assetRepository = assetRepository;
    }

    @GetMapping
    public List<Asset> list() { return assetRepository.findAll(); }

    @GetMapping("/{id}")
    public Asset get(@PathVariable Long id) {
        return assetRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Activo no encontrado"));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public Asset create(@Valid @RequestBody AssetRequest request) { return assetRepository.save(toAsset(new Asset(), request)); }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public Asset update(@PathVariable Long id, @Valid @RequestBody AssetRequest request) {
        Asset asset = assetRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Activo no encontrado"));
        return assetRepository.save(toAsset(asset, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) { assetRepository.deleteById(id); }

    private Asset toAsset(Asset asset, AssetRequest request) {
        asset.setCode(request.code()); asset.setName(request.name()); asset.setCategory(request.category()); asset.setOwner(request.owner());
        asset.setCriticality(request.criticality() != null ? request.criticality() : AssetCriticality.MEDIUM);
        asset.setStatus(request.status() != null ? request.status() : AssetStatus.ACTIVE);
        asset.setLogicalLocation(request.logicalLocation());
        return asset;
    }
}
