package edu.upc.ciberdefensa.domain.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "failed_auth_logs", indexes = {
        @Index(name = "idx_failed_auth_email", columnList = "email"),
        @Index(name = "idx_failed_auth_attempted_at", columnList = "attempted_at")
})
public class FailedAuthLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(length = 160)
    private String email;
    @Column(name = "ip_address", length = 80)
    private String ipAddress;
    @Column(name = "user_agent", length = 300)
    private String userAgent;
    @Column(length = 300)
    private String reason;
    @Column(length = 80)
    private String source = "WEB_APP";
    @Column(name = "attempted_at", nullable = false)
    private LocalDateTime attemptedAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }
    public String getUserAgent() { return userAgent; }
    public void setUserAgent(String userAgent) { this.userAgent = userAgent; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public LocalDateTime getAttemptedAt() { return attemptedAt; }
    public void setAttemptedAt(LocalDateTime attemptedAt) { this.attemptedAt = attemptedAt; }
}
