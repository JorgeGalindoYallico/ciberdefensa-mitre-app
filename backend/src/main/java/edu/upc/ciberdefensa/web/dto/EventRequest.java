package edu.upc.ciberdefensa.web.dto;

import edu.upc.ciberdefensa.domain.enums.NotificationChannel;
import edu.upc.ciberdefensa.domain.enums.Severity;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;

public record EventRequest(
        LocalDateTime timestamp,
        String source,
        String username,
        @NotBlank String eventType,
        @NotBlank String description,
        Severity severity,
        Long assetId,
        String assetCode,
        Integer riskScore,
        String rawPayload,
        Boolean notifyOnSave,
        NotificationChannel notificationChannel,
        String notificationRecipient,
        String notificationRecipientName
) {}
