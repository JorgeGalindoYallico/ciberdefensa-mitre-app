package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.enums.IncidentStatus;
import edu.upc.ciberdefensa.domain.model.Alert;
import edu.upc.ciberdefensa.domain.model.Incident;
import edu.upc.ciberdefensa.repository.AlertRepository;
import edu.upc.ciberdefensa.repository.IncidentRepository;
import edu.upc.ciberdefensa.service.ResourceNotFoundException;
import edu.upc.ciberdefensa.web.dto.IncidentRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/incidents")
public class IncidentController {
    private final IncidentRepository incidentRepository;
    private final AlertRepository alertRepository;

    public IncidentController(IncidentRepository incidentRepository, AlertRepository alertRepository) {
        this.incidentRepository = incidentRepository;
        this.alertRepository = alertRepository;
    }

    @GetMapping
    public List<Incident> list() { return incidentRepository.findTop20ByOrderByOpenedAtDesc(); }

    @GetMapping("/{id}")
    public Incident get(@PathVariable Long id) {
        return incidentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Incidente no encontrado"));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public Incident create(@Valid @RequestBody IncidentRequest request) {
        Incident incident = new Incident();
        return incidentRepository.save(applyRequest(incident, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public Incident update(@PathVariable Long id, @Valid @RequestBody IncidentRequest request) {
        Incident incident = get(id);
        return incidentRepository.save(applyRequest(incident, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public Incident status(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Incident incident = get(id);
        IncidentStatus status = IncidentStatus.valueOf(body.getOrDefault("status", "IN_ANALYSIS").toUpperCase());
        incident.setStatus(status);
        if (status == IncidentStatus.CLOSED || status == IncidentStatus.MITIGATED) {
            incident.setClosedAt(LocalDateTime.now());
        }
        return incidentRepository.save(incident);
    }

    private Incident applyRequest(Incident incident, IncidentRequest request) {
        if (request.alertId() != null) {
            Alert alert = alertRepository.findById(request.alertId()).orElseThrow(() -> new ResourceNotFoundException("Alerta no encontrada"));
            incident.setAlert(alert);
        }
        incident.setTitle(request.title());
        if (request.status() != null) incident.setStatus(request.status());
        if (request.severity() != null) incident.setSeverity(request.severity());
        incident.setResponsible(request.responsible());
        incident.setEvidence(request.evidence());
        incident.setActionsTaken(request.actionsTaken());
        incident.setObservations(request.observations());
        return incident;
    }
}
