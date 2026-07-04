package edu.upc.ciberdefensa.domain.model;

import jakarta.persistence.*;

@Entity
@Table(name = "mitre_techniques", indexes = {
        @Index(name = "idx_mitre_technique_id", columnList = "technique_id"),
        @Index(name = "idx_mitre_tactic_id", columnList = "tactic_id")
})
public class MitreTechnique {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "tactic_id", nullable = false, length = 30)
    private String tacticId;
    @Column(name = "tactic_name", nullable = false, length = 120)
    private String tacticName;
    @Column(name = "technique_id", nullable = false, length = 30)
    private String techniqueId;
    @Column(name = "technique_name", nullable = false, length = 180)
    private String techniqueName;
    @Column(length = 800)
    private String description;
    @Column(length = 1200)
    private String recommendation;
    @Column(nullable = false)
    private boolean active = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTacticId() { return tacticId; }
    public void setTacticId(String tacticId) { this.tacticId = tacticId; }
    public String getTacticName() { return tacticName; }
    public void setTacticName(String tacticName) { this.tacticName = tacticName; }
    public String getTechniqueId() { return techniqueId; }
    public void setTechniqueId(String techniqueId) { this.techniqueId = techniqueId; }
    public String getTechniqueName() { return techniqueName; }
    public void setTechniqueName(String techniqueName) { this.techniqueName = techniqueName; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getRecommendation() { return recommendation; }
    public void setRecommendation(String recommendation) { this.recommendation = recommendation; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
