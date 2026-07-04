package edu.upc.ciberdefensa.domain.model;

import edu.upc.ciberdefensa.domain.enums.AlertStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "alerts", indexes = {
        @Index(name = "idx_alerts_status", columnList = "status"),
        @Index(name = "idx_alerts_severity", columnList = "severity"),
        @Index(name = "idx_alerts_created_at", columnList = "created_at")
})
public class Alert {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 180)
    private String title;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private Severity severity;
    @Column(name = "risk_score", nullable = false)
    private Integer riskScore;
    @Column(length = 1200)
    private String recommendation;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private AlertStatus status = AlertStatus.OPEN;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "event_id")
    private SecurityEvent event;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "asset_id")
    private Asset asset;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "mitre_technique_id")
    private MitreTechnique mitreTechnique;
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public Severity getSeverity() { return severity; }
    public void setSeverity(Severity severity) { this.severity = severity; }
    public Integer getRiskScore() { return riskScore; }
    public void setRiskScore(Integer riskScore) { this.riskScore = riskScore; }
    public String getRecommendation() { return recommendation; }
    public void setRecommendation(String recommendation) { this.recommendation = recommendation; }
    public AlertStatus getStatus() { return status; }
    public void setStatus(AlertStatus status) { this.status = status; }
    public SecurityEvent getEvent() { return event; }
    public void setEvent(SecurityEvent event) { this.event = event; }
    public Asset getAsset() { return asset; }
    public void setAsset(Asset asset) { this.asset = asset; }
    public MitreTechnique getMitreTechnique() { return mitreTechnique; }
    public void setMitreTechnique(MitreTechnique mitreTechnique) { this.mitreTechnique = mitreTechnique; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
