package edu.upc.ciberdefensa.service;

import edu.upc.ciberdefensa.domain.enums.EventStatus;
import edu.upc.ciberdefensa.domain.enums.NotificationChannel;
import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.Asset;
import edu.upc.ciberdefensa.domain.model.SecurityEvent;
import edu.upc.ciberdefensa.repository.AssetRepository;
import edu.upc.ciberdefensa.repository.SecurityEventRepository;
import edu.upc.ciberdefensa.web.dto.EventRequest;
import edu.upc.ciberdefensa.web.dto.RiskUpdateRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class EventService {
    private final SecurityEventRepository eventRepository;
    private final AssetRepository assetRepository;
    private final DetectionEngineService detectionEngineService;

    public EventService(SecurityEventRepository eventRepository, AssetRepository assetRepository, DetectionEngineService detectionEngineService) {
        this.eventRepository = eventRepository;
        this.assetRepository = assetRepository;
        this.detectionEngineService = detectionEngineService;
    }

    public List<SecurityEvent> search(String keyword, String eventType, Severity severity, EventStatus status, LocalDateTime fromDate, LocalDateTime toDate) {
        String normalizedKeyword = normalize(keyword);
        String normalizedEventType = normalize(eventType);

        return eventRepository.findAll(Sort.by(Sort.Direction.DESC, "timestamp"))
                .stream()
                .filter(event -> normalizedKeyword == null || containsIgnoreCase(event.getDescription(), normalizedKeyword)
                        || containsIgnoreCase(event.getSource(), normalizedKeyword)
                        || containsIgnoreCase(event.getUsername(), normalizedKeyword))
                .filter(event -> normalizedEventType == null || equalsIgnoreCase(event.getEventType(), normalizedEventType))
                .filter(event -> severity == null || event.getSeverity() == severity)
                .filter(event -> status == null || event.getStatus() == status)
                .filter(event -> fromDate == null || !event.getTimestamp().isBefore(fromDate))
                .filter(event -> toDate == null || !event.getTimestamp().isAfter(toDate))
                .toList();
    }

    @Transactional
    public SecurityEvent create(EventRequest request) {
        SecurityEvent event = new SecurityEvent();
        event.setTimestamp(request.timestamp() != null ? request.timestamp() : LocalDateTime.now());
        event.setSource(request.source());
        event.setUsername(request.username());
        event.setEventType(request.eventType());
        event.setDescription(request.description());
        event.setSeverity(request.severity() != null ? request.severity() : Severity.MEDIUM);
        if (request.riskScore() != null) {
            event.setRiskScore(Math.max(0, Math.min(100, request.riskScore())));
        }
        event.setRawPayload(request.rawPayload());
        if (request.assetId() != null) {
            Asset asset = assetRepository.findById(request.assetId())
                    .orElseThrow(() -> new ResourceNotFoundException("Activo no encontrado"));
            event.setAsset(asset);
        } else if (request.assetCode() != null && !request.assetCode().isBlank()) {
            assetRepository.findByCode(request.assetCode().trim()).ifPresent(event::setAsset);
        }
        SecurityEvent saved = eventRepository.save(event);
        boolean notifyOnSave = request.notifyOnSave() == null || request.notifyOnSave();
        NotificationChannel channel = request.notificationChannel();
        String recipient = request.notificationRecipient();
        String recipientName = request.notificationRecipientName();
        return detectionEngineService.analyze(saved, notifyOnSave, channel, recipient, recipientName);
    }

    @Transactional
    public SecurityEvent updateRisk(Long id, RiskUpdateRequest request) {
        SecurityEvent event = getById(id);
        if (event.getStatus() == EventStatus.RESOLVED) {
            throw new IllegalStateException("No se puede modificar un evento resuelto");
        }
        event.setSeverity(request.severity());
        if (request.riskScore() != null) event.setRiskScore(Math.max(0, Math.min(100, request.riskScore())));
        return eventRepository.save(event);
    }

    @Transactional
    public SecurityEvent resolve(Long id) {
        SecurityEvent event = getById(id);
        event.setStatus(EventStatus.RESOLVED);
        return eventRepository.save(event);
    }

    @Transactional
    public void markFalsePositive(Long id) {
        SecurityEvent event = getById(id);
        event.setStatus(EventStatus.FALSE_POSITIVE);
        eventRepository.save(event);
    }

    public SecurityEvent getById(Long id) {
        return eventRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Evento no encontrado"));
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.toLowerCase();
    }

    private boolean containsIgnoreCase(String value, String search) {
        return value != null && value.toLowerCase().contains(search);
    }

    private boolean equalsIgnoreCase(String value, String search) {
        return value != null && value.equalsIgnoreCase(search);
    }
}
