package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.enums.EventStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.SecurityEvent;
import edu.upc.ciberdefensa.service.EventService;
import edu.upc.ciberdefensa.web.dto.EventRequest;
import edu.upc.ciberdefensa.web.dto.RiskUpdateRequest;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/events")
public class EventController {
    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public List<SecurityEvent> search(@RequestParam(required = false) String keyword,
                                      @RequestParam(required = false) String eventType,
                                      @RequestParam(required = false) Severity severity,
                                      @RequestParam(required = false) EventStatus status,
                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fromDate,
                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime toDate) {
        return eventService.search(keyword, eventType, severity, status, fromDate, toDate);
    }

    @GetMapping("/{id}")
    public SecurityEvent get(@PathVariable Long id) { return eventService.getById(id); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public SecurityEvent create(@Valid @RequestBody EventRequest request) { return eventService.create(request); }

    @PatchMapping("/{id}/risk")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public SecurityEvent updateRisk(@PathVariable Long id, @Valid @RequestBody RiskUpdateRequest request) {
        return eventService.updateRisk(id, request);
    }

    @PatchMapping("/{id}/resolve")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public SecurityEvent resolve(@PathVariable Long id) { return eventService.resolve(id); }

    @DeleteMapping("/{id}/false-positive")
    @PreAuthorize("hasRole('ADMIN')")
    public void falsePositive(@PathVariable Long id) { eventService.markFalsePositive(id); }
}
