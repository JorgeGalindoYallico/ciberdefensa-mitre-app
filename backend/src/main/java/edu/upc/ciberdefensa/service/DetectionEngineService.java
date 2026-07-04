package edu.upc.ciberdefensa.service;

import edu.upc.ciberdefensa.domain.enums.*;
import edu.upc.ciberdefensa.domain.model.*;
import edu.upc.ciberdefensa.repository.AlertRepository;
import edu.upc.ciberdefensa.repository.DetectionRuleRepository;
import edu.upc.ciberdefensa.repository.SecurityEventRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.Locale;
import java.util.Optional;

@Service
public class DetectionEngineService {
    private final DetectionRuleRepository ruleRepository;
    private final SecurityEventRepository eventRepository;
    private final AlertRepository alertRepository;
    private final NotificationService notificationService;

    public DetectionEngineService(DetectionRuleRepository ruleRepository,
                                  SecurityEventRepository eventRepository,
                                  AlertRepository alertRepository,
                                  NotificationService notificationService) {
        this.ruleRepository = ruleRepository;
        this.eventRepository = eventRepository;
        this.alertRepository = alertRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public SecurityEvent analyze(SecurityEvent event) {
        return analyze(event, true, null, null, null);
    }

    @Transactional
    public SecurityEvent analyze(SecurityEvent event, boolean notifyOnHighRisk, NotificationChannel notificationChannel, String notificationRecipient) {
        return analyze(event, notifyOnHighRisk, notificationChannel, notificationRecipient, null);
    }

    @Transactional
    public SecurityEvent analyze(SecurityEvent event, boolean notifyOnHighRisk, NotificationChannel notificationChannel, String notificationRecipient, String notificationRecipientName) {
        Optional<DetectionRule> matchedRule = ruleRepository.findByActiveTrue().stream()
                .filter(rule -> matches(rule, event))
                .max(Comparator.comparing(rule -> severityScore(rule.getSeveritySuggested())));

        matchedRule.ifPresent(rule -> {
            event.setMitreTechnique(rule.getMitreTechnique());
            if (severityScore(rule.getSeveritySuggested()) > severityScore(event.getSeverity())) {
                event.setSeverity(rule.getSeveritySuggested());
            }
        });

        int risk = calculateRiskScore(event, matchedRule.orElse(null));
        event.setRiskScore(risk);
        if (risk >= 60 || matchedRule.isPresent() || notifyOnHighRisk) {
            event.setStatus(EventStatus.SUSPICIOUS);
        }
        SecurityEvent saved = eventRepository.save(event);

        // Regla corregida:
        // - Si el riesgo es alto, siempre se crea alerta preventiva.
        // - Si el usuario marcó "Enviar automáticamente", también se crea alerta aunque el evento sea LOW/MEDIUM.
        //   Así el canal elegido envía la alerta y el estado ya no se queda en PENDING.
        if (risk >= 60 || notifyOnHighRisk) {
            createAlert(saved, matchedRule.orElse(null), notifyOnHighRisk, notificationChannel, notificationRecipient, notificationRecipientName);
        }
        return saved;
    }

    private boolean matches(DetectionRule rule, SecurityEvent event) {
        String eventType = event.getEventType() == null ? "" : event.getEventType();
        boolean typeMatches = rule.getEventType() == null || rule.getEventType().isBlank()
                || eventType.equalsIgnoreCase(rule.getEventType());
        String searchable = String.join(" ",
                nullToBlank(event.getDescription()),
                nullToBlank(event.getRawPayload()),
                nullToBlank(event.getSource()),
                nullToBlank(event.getUsername())).toLowerCase(Locale.ROOT);
        for (String keyword : rule.getKeywordPattern().toLowerCase(Locale.ROOT).split("\\|")) {
            if (typeMatches && searchable.contains(keyword.trim())) {
                return true;
            }
        }
        return false;
    }

    private int calculateRiskScore(SecurityEvent event, DetectionRule rule) {
        int risk = severityScore(event.getSeverity());
        if (event.getAsset() != null) risk += criticalityScore(event.getAsset().getCriticality());
        if (rule != null) risk += severityScore(rule.getSeveritySuggested()) / 2;
        if (event.getMitreTechnique() != null && "Exfiltration".equalsIgnoreCase(event.getMitreTechnique().getTacticName())) risk += 20;
        if (event.getUsername() != null && event.getEventType() != null) {
            long repeats = eventRepository.countByUsernameAndEventTypeAndTimestampAfter(event.getUsername(), event.getEventType(), LocalDateTime.now().minusHours(1));
            risk += Math.min(15, (int) repeats * 3);
        }
        int manualRisk = event.getRiskScore() != null ? event.getRiskScore() : 0;
        return Math.min(100, Math.max(risk, manualRisk));
    }

    private void createAlert(SecurityEvent event, DetectionRule rule, boolean notifyOnHighRisk, NotificationChannel notificationChannel, String notificationRecipient, String notificationRecipientName) {
        Alert alert = new Alert();
        alert.setTitle("Actividad sospechosa: " + event.getEventType());
        alert.setSeverity(event.getSeverity());
        alert.setRiskScore(event.getRiskScore());
        alert.setEvent(event);
        alert.setAsset(event.getAsset());
        alert.setMitreTechnique(event.getMitreTechnique());
        String recommendation = rule != null && rule.getRecommendation() != null ? rule.getRecommendation() :
                event.getMitreTechnique() != null ? event.getMitreTechnique().getRecommendation() :
                "Revisar el evento, validar el activo afectado y documentar la acción realizada.";
        alert.setRecommendation(recommendation);
        Alert savedAlert = alertRepository.save(alert);

        boolean requiresTiRecommendation = savedAlert.getSeverity() == Severity.HIGH || savedAlert.getSeverity() == Severity.CRITICAL;
        if (requiresTiRecommendation) {
            notificationService.recordAutomaticRecommendation(savedAlert);
        }

        if (notifyOnHighRisk) {
            if (notificationChannel != null && notificationRecipient != null && !notificationRecipient.isBlank()) {
                notificationService.createPreventiveAlert(savedAlert, notificationChannel, notificationRecipient, notificationRecipientName);
            } else {
                notificationService.createPreventiveAlert(savedAlert);
            }
        }
    }

    private int severityScore(Severity severity) {
        if (severity == null) return 20;
        return switch (severity) {
            case LOW -> 20;
            case MEDIUM -> 40;
            case HIGH -> 60;
            case CRITICAL -> 80;
        };
    }

    private int criticalityScore(AssetCriticality criticality) {
        if (criticality == null) return 10;
        return switch (criticality) {
            case LOW -> 5;
            case MEDIUM -> 10;
            case HIGH -> 20;
            case CRITICAL -> 30;
        };
    }

    private String nullToBlank(String value) {
        return value == null ? "" : value;
    }
}
