package edu.upc.ciberdefensa.domain.model;

import edu.upc.ciberdefensa.domain.enums.EventStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "security_events", indexes = {
        @Index(name = "idx_events_timestamp", columnList = "timestamp"),
        @Index(name = "idx_events_severity", columnList = "severity"),
        @Index(name = "idx_events_event_type", columnList = "event_type"),
        @Index(name = "idx_events_status", columnList = "status")
})
public class SecurityEvent {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private LocalDateTime timestamp = LocalDateTime.now();
    @Column(length = 120)
    private String source;
    @Column(length = 120)
    private String username;
    @Column(name = "event_type", nullable = false, length = 80)
    private String eventType;
    @Column(nullable = false, length = 1200)
    private String description;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private Severity severity = Severity.MEDIUM;
    @Column(name = "risk_score", nullable = false)
    private Integer riskScore = 0;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private EventStatus status = EventStatus.PENDING;
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "asset_id")
    private Asset asset;
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "mitre_technique_id")
    private MitreTechnique mitreTechnique;
    @Column(name = "raw_payload", length = 4000)
    private String rawPayload;
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public LocalDateTime getTimestamp() { return timestamp; }
    public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Severity getSeverity() { return severity; }
    public void setSeverity(Severity severity) { this.severity = severity; }
    public Integer getRiskScore() { return riskScore; }
    public void setRiskScore(Integer riskScore) { this.riskScore = riskScore; }
    public EventStatus getStatus() { return status; }
    public void setStatus(EventStatus status) { this.status = status; }
    public Asset getAsset() { return asset; }
    public void setAsset(Asset asset) { this.asset = asset; }
    public MitreTechnique getMitreTechnique() { return mitreTechnique; }
    public void setMitreTechnique(MitreTechnique mitreTechnique) { this.mitreTechnique = mitreTechnique; }
    public String getRawPayload() { return rawPayload; }
    public void setRawPayload(String rawPayload) { this.rawPayload = rawPayload; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
