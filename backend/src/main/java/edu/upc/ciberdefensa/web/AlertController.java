package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.enums.AlertStatus;
import edu.upc.ciberdefensa.domain.enums.IncidentStatus;
import edu.upc.ciberdefensa.domain.model.Alert;
import edu.upc.ciberdefensa.domain.model.Incident;
import edu.upc.ciberdefensa.repository.AlertRepository;
import edu.upc.ciberdefensa.repository.IncidentRepository;
import edu.upc.ciberdefensa.service.ResourceNotFoundException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/alerts")
public class AlertController {
    private final AlertRepository alertRepository;
    private final IncidentRepository incidentRepository;

    public AlertController(AlertRepository alertRepository, IncidentRepository incidentRepository) {
        this.alertRepository = alertRepository;
        this.incidentRepository = incidentRepository;
    }

    @GetMapping
    public List<Alert> list() { return alertRepository.findTop20ByOrderByCreatedAtDesc(); }

    @GetMapping("/{id}")
    public Alert get(@PathVariable Long id) {
        return alertRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Alerta no encontrada"));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public Alert updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Alert alert = get(id);
        alert.setStatus(AlertStatus.valueOf(body.getOrDefault("status", "IN_REVIEW").toUpperCase()));
        return alertRepository.save(alert);
    }

    @PostMapping("/{id}/incident")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public Incident createIncident(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        Alert alert = get(id);
        Incident incident = new Incident();
        incident.setAlert(alert);
        incident.setTitle(body != null && body.containsKey("title") ? body.get("title") : alert.getTitle());
        incident.setSeverity(alert.getSeverity());
        incident.setStatus(IncidentStatus.OPEN);
        incident.setResponsible(body != null ? body.get("responsible") : null);
        incident.setEvidence(body != null ? body.get("evidence") : "Generado desde alerta " + id);
        incident.setObservations(body != null ? body.get("observations") : alert.getRecommendation());
        alert.setStatus(AlertStatus.IN_REVIEW);
        alertRepository.save(alert);
        return incidentRepository.save(incident);
    }
}
