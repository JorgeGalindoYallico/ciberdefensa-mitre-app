package edu.upc.ciberdefensa.domain.model;

import edu.upc.ciberdefensa.domain.enums.AssetCriticality;
import edu.upc.ciberdefensa.domain.enums.AssetStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;

import java.time.LocalDateTime;

@Entity
@Table(name = "assets", indexes = {
        @Index(name = "idx_assets_code", columnList = "code", unique = true),
        @Index(name = "idx_assets_criticality", columnList = "criticality")
})
public class Asset {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @NotBlank @Column(nullable = false, unique = true, length = 40)
    private String code;
    @NotBlank @Column(nullable = false, length = 140)
    private String name;
    @Column(length = 80)
    private String category;
    @Column(length = 120)
    private String owner;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private AssetCriticality criticality = AssetCriticality.MEDIUM;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private AssetStatus status = AssetStatus.ACTIVE;
    @Column(name = "logical_location", length = 160)
    private String logicalLocation;
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getOwner() { return owner; }
    public void setOwner(String owner) { this.owner = owner; }
    public AssetCriticality getCriticality() { return criticality; }
    public void setCriticality(AssetCriticality criticality) { this.criticality = criticality; }
    public AssetStatus getStatus() { return status; }
    public void setStatus(AssetStatus status) { this.status = status; }
    public String getLogicalLocation() { return logicalLocation; }
    public void setLogicalLocation(String logicalLocation) { this.logicalLocation = logicalLocation; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
