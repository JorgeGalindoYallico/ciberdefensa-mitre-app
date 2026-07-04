package edu.upc.ciberdefensa.domain.model;

import edu.upc.ciberdefensa.domain.enums.Severity;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "ti_chatbot_messages", indexes = {
        @Index(name = "idx_chatbot_created_at", columnList = "created_at"),
        @Index(name = "idx_chatbot_severity", columnList = "severity")
})
public class TiChatbotMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String sender = "BOT";

    @Column(nullable = false, length = 2200)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Severity severity = Severity.MEDIUM;

    @Column(nullable = false, length = 40)
    private String channel = "INTERNAL";

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "event_id")
    private SecurityEvent event;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "raw_log_id")
    private RawSecurityLog rawLog;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSender() { return sender; }
    public void setSender(String sender) { this.sender = sender; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public Severity getSeverity() { return severity; }
    public void setSeverity(Severity severity) { this.severity = severity; }
    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }
    public SecurityEvent getEvent() { return event; }
    public void setEvent(SecurityEvent event) { this.event = event; }
    public RawSecurityLog getRawLog() { return rawLog; }
    public void setRawLog(RawSecurityLog rawLog) { this.rawLog = rawLog; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
