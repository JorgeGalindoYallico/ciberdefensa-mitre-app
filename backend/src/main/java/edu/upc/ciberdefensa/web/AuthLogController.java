package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.model.FailedAuthLog;
import edu.upc.ciberdefensa.repository.FailedAuthLogRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth-logs")
public class AuthLogController {
    private final FailedAuthLogRepository repository;

    public AuthLogController(FailedAuthLogRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public List<Map<String, Object>> list() {
        List<FailedAuthLog> rows = repository.findAll().stream()
                .sorted(Comparator.comparing(FailedAuthLog::getAttemptedAt, Comparator.nullsLast(Comparator.naturalOrder())).reversed())
                .toList();

        Map<String, GroupedAuthLog> grouped = new LinkedHashMap<>();
        for (FailedAuthLog log : rows) {
            String email = normalize(log.getEmail(), "desconocido");
            String ip = normalize(log.getIpAddress(), "0.0.0.0");
            String source = normalize(log.getSource(), "WEB_APP");
            String key = email + "|" + ip + "|" + source;
            GroupedAuthLog group = grouped.computeIfAbsent(key, k -> new GroupedAuthLog(log));
            group.count++;
            if (isAfter(log.getAttemptedAt(), group.latest.getAttemptedAt())) {
                group.latest = log;
            }
        }

        return grouped.values().stream()
                .sorted((a, b) -> compareDateDesc(a.latest.getAttemptedAt(), b.latest.getAttemptedAt()))
                .limit(50)
                .map(GroupedAuthLog::toMap)
                .toList();
    }

    private String normalize(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim().toLowerCase();
    }

    private boolean isAfter(LocalDateTime a, LocalDateTime b) {
        if (a == null) return false;
        if (b == null) return true;
        return a.isAfter(b);
    }

    private int compareDateDesc(LocalDateTime a, LocalDateTime b) {
        if (a == null && b == null) return 0;
        if (a == null) return 1;
        if (b == null) return -1;
        return b.compareTo(a);
    }

    private static class GroupedAuthLog {
        FailedAuthLog latest;
        int count = 0;

        GroupedAuthLog(FailedAuthLog latest) {
            this.latest = latest;
        }

        Map<String, Object> toMap() {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", latest.getId());
            map.put("attemptedAt", latest.getAttemptedAt());
            map.put("email", latest.getEmail());
            map.put("ipAddress", latest.getIpAddress());
            map.put("source", latest.getSource());
            map.put("reason", latest.getReason());
            map.put("userAgent", latest.getUserAgent());
            map.put("attempts", count);
            map.put("grouped", true);
            return map;
        }
    }
}
