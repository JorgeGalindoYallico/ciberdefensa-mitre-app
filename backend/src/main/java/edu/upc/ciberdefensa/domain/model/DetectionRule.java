package edu.upc.ciberdefensa.domain.model;

import edu.upc.ciberdefensa.domain.enums.Severity;
import jakarta.persistence.*;

@Entity
@Table(name = "detection_rules", indexes = {
        @Index(name = "idx_rules_active", columnList = "active"),
        @Index(name = "idx_rules_event_type", columnList = "event_type")
})
public class DetectionRule {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 160)
    private String name;
    @Column(name = "event_type", length = 80)
    private String eventType;
    @Column(name = "keyword_pattern", nullable = false, length = 220)
    private String keywordPattern;
    @Enumerated(EnumType.STRING)
    @Column(name = "severity_suggested", nullable = false, length = 20)
    private Severity severitySuggested = Severity.MEDIUM;
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "mitre_technique_id")
    private MitreTechnique mitreTechnique;
    @Column(length = 900)
    private String recommendation;
    @Column(nullable = false)
    private boolean active = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }
    public String getKeywordPattern() { return keywordPattern; }
    public void setKeywordPattern(String keywordPattern) { this.keywordPattern = keywordPattern; }
    public Severity getSeveritySuggested() { return severitySuggested; }
    public void setSeveritySuggested(Severity severitySuggested) { this.severitySuggested = severitySuggested; }
    public MitreTechnique getMitreTechnique() { return mitreTechnique; }
    public void setMitreTechnique(MitreTechnique mitreTechnique) { this.mitreTechnique = mitreTechnique; }
    public String getRecommendation() { return recommendation; }
    public void setRecommendation(String recommendation) { this.recommendation = recommendation; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
