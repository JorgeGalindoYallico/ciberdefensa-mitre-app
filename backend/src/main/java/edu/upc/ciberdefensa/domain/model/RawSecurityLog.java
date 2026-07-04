package edu.upc.ciberdefensa.domain.model;

import edu.upc.ciberdefensa.domain.enums.Severity;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "raw_security_logs", indexes = {
        @Index(name = "idx_raw_logs_ingested_at", columnList = "ingested_at"),
        @Index(name = "idx_raw_logs_severity", columnList = "severity"),
        @Index(name = "idx_raw_logs_source_system", columnList = "source_system")
})
public class RawSecurityLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "source_system", length = 120)
    private String sourceSystem;

    @Column(name = "host_name", length = 120)
    private String hostName;

    @Column(name = "raw_line", nullable = false, length = 4000)
    private String rawLine;

    @Column(name = "normalized_message", length = 1400)
    private String normalizedMessage;

    @Column(name = "event_type", length = 80)
    private String eventType;

    @Column(name = "username", length = 120)
    private String username;

    @Column(name = "ip_address", length = 80)
    private String ipAddress;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Severity severity = Severity.MEDIUM;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "created_event_id")
    private SecurityEvent createdEvent;

    @Column(name = "ingested_at", nullable = false)
    private LocalDateTime ingestedAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSourceSystem() { return sourceSystem; }
    public void setSourceSystem(String sourceSystem) { this.sourceSystem = sourceSystem; }
    public String getHostName() { return hostName; }
    public void setHostName(String hostName) { this.hostName = hostName; }
    public String getRawLine() { return rawLine; }
    public void setRawLine(String rawLine) { this.rawLine = rawLine; }
    public String getNormalizedMessage() { return normalizedMessage; }
    public void setNormalizedMessage(String normalizedMessage) { this.normalizedMessage = normalizedMessage; }
    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }
    public Severity getSeverity() { return severity; }
    public void setSeverity(Severity severity) { this.severity = severity; }
    public SecurityEvent getCreatedEvent() { return createdEvent; }
    public void setCreatedEvent(SecurityEvent createdEvent) { this.createdEvent = createdEvent; }
    public LocalDateTime getIngestedAt() { return ingestedAt; }
    public void setIngestedAt(LocalDateTime ingestedAt) { this.ingestedAt = ingestedAt; }
}
