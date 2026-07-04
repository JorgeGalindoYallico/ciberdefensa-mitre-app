package edu.upc.ciberdefensa.service;

import edu.upc.ciberdefensa.domain.enums.AlertStatus;
import edu.upc.ciberdefensa.domain.enums.IncidentStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.SecurityEvent;
import edu.upc.ciberdefensa.repository.AlertRepository;
import edu.upc.ciberdefensa.repository.AssetRepository;
import edu.upc.ciberdefensa.repository.IncidentRepository;
import edu.upc.ciberdefensa.repository.SecurityEventRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {
    private final SecurityEventRepository eventRepository;
    private final AlertRepository alertRepository;
    private final IncidentRepository incidentRepository;
    private final AssetRepository assetRepository;

    private static final DateTimeFormatter DATE_LABEL = DateTimeFormatter.ofPattern("dd MMM");
    private static final DateTimeFormatter DATE_TIME_LABEL = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");

    public DashboardService(SecurityEventRepository eventRepository,
                            AlertRepository alertRepository,
                            IncidentRepository incidentRepository,
                            AssetRepository assetRepository) {
        this.eventRepository = eventRepository;
        this.alertRepository = alertRepository;
        this.incidentRepository = incidentRepository;
        this.assetRepository = assetRepository;
    }

    public Map<String, Object> getDashboard() {
        LocalDate today = LocalDate.now();
        LocalDateTime todayStart = today.atStartOfDay();
        LocalDateTime tomorrowStart = today.plusDays(1).atStartOfDay();
        LocalDateTime yesterdayStart = today.minusDays(1).atStartOfDay();
        LocalDateTime weekStart = today.minusDays(6).atStartOfDay();
        LocalDateTime weekEnd = LocalDateTime.of(today, LocalTime.MAX);

        long totalEvents = eventRepository.count();
        long eventsToday = eventRepository.countByTimestampBetween(todayStart, tomorrowStart);
        long eventsYesterday = eventRepository.countByTimestampBetween(yesterdayStart, todayStart);
        long criticalEvents = eventRepository.countBySeverity(Severity.CRITICAL);
        long activeAlerts = alertRepository.countByStatus(AlertStatus.OPEN);
        long openIncidents = incidentRepository.countByStatus(IncidentStatus.OPEN);
        long monitoredSystems = assetRepository.count();

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("totalEvents", totalEvents);
        data.put("eventsToday", eventsToday);
        data.put("eventsYesterday", eventsYesterday);
        data.put("eventsTrendText", buildTrendText(eventsToday, eventsYesterday));
        data.put("activeAlerts", activeAlerts);
        data.put("criticalAlerts", criticalEvents);
        data.put("openIncidents", openIncidents);
        data.put("systemsMonitored", monitoredSystems);
        data.put("lastUpdated", LocalDateTime.now().format(DATE_TIME_LABEL));
        data.put("eventsBySeverity", normalizedSeverityMap());
        data.put("eventsByDay", buildEventsByDay(weekStart, weekEnd));
        data.put("latestEvents", eventRepository.findTop10ByOrderByTimestampDesc().stream().map(this::eventRow).toList());
        data.put("criticalEventsRecent", eventRepository.findTop8BySeverityOrderByTimestampDesc(Severity.CRITICAL).stream().map(this::eventRow).toList());
        data.put("alertsByTechnique", toMap(alertRepository.countByTechnique()));
        data.put("incidentsByStatus", toMap(incidentRepository.countByStatusGrouped()));
        return data;
    }

    private String buildTrendText(long today, long yesterday) {
        if (yesterday == 0 && today == 0) return "Sin cambios hoy";
        if (yesterday == 0) return "+" + today + " eventos hoy";
        long diff = today - yesterday;
        long pct = Math.round((diff * 100.0) / yesterday);
        if (diff > 0) return "↑ " + pct + "% respecto a ayer";
        if (diff < 0) return "↓ " + Math.abs(pct) + "% respecto a ayer";
        return "Sin cambios respecto a ayer";
    }

    private Map<String, Long> normalizedSeverityMap() {
        Map<String, Long> result = new LinkedHashMap<>();
        result.put("CRITICAL", 0L);
        result.put("HIGH", 0L);
        result.put("MEDIUM", 0L);
        result.put("LOW", 0L);
        for (Object[] row : eventRepository.countBySeverityGrouped()) {
            if (row[0] != null && row[1] != null) {
                result.put(String.valueOf(row[0]), (Long) row[1]);
            }
        }
        return result;
    }

    private List<Map<String, Object>> buildEventsByDay(LocalDateTime start, LocalDateTime end) {
        Map<LocalDate, Long> counts = new LinkedHashMap<>();
        LocalDate cursor = start.toLocalDate();
        LocalDate last = end.toLocalDate();
        while (!cursor.isAfter(last)) {
            counts.put(cursor, 0L);
            cursor = cursor.plusDays(1);
        }
        for (SecurityEvent event : eventRepository.findByTimestampBetweenOrderByTimestampAsc(start, end)) {
            LocalDate day = event.getTimestamp().toLocalDate();
            counts.computeIfPresent(day, (k, v) -> v + 1);
        }
        List<Map<String, Object>> rows = new ArrayList<>();
        counts.forEach((day, count) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("date", day.toString());
            row.put("label", day.format(DATE_LABEL));
            row.put("count", count);
            rows.add(row);
        });
        return rows;
    }

    private Map<String, Object> eventRow(SecurityEvent event) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", event.getId());
        row.put("date", event.getTimestamp() != null ? event.getTimestamp().format(DATE_TIME_LABEL) : "-");
        row.put("type", safe(event.getEventType(), "EVENTO"));
        row.put("description", safe(event.getDescription(), "Sin descripción"));
        row.put("origin", safe(event.getSource(), "Sin origen"));
        row.put("username", safe(event.getUsername(), "Sin usuario"));
        row.put("severity", event.getSeverity() != null ? event.getSeverity().name() : "MEDIUM");
        row.put("riskScore", event.getRiskScore() != null ? event.getRiskScore() : 0);
        row.put("status", event.getStatus() != null ? event.getStatus().name() : "PENDING");
        row.put("asset", event.getAsset() != null ? safe(event.getAsset().getName(), event.getAsset().getCode()) : "Sin activo");
        row.put("mitre", event.getMitreTechnique() != null ? event.getMitreTechnique().getTechniqueId() + " - " + event.getMitreTechnique().getTechniqueName() : "Sin técnica MITRE asociada");
        return row;
    }

    private String safe(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    private Map<String, Long> toMap(java.util.List<Object[]> rows) {
        Map<String, Long> result = new LinkedHashMap<>();
        for (Object[] row : rows) {
            result.put(String.valueOf(row[0]), (Long) row[1]);
        }
        return result;
    }
}
