package edu.upc.ciberdefensa.web.dto;

import edu.upc.ciberdefensa.domain.enums.IncidentStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import jakarta.validation.constraints.NotBlank;

public record IncidentRequest(Long alertId, @NotBlank String title, IncidentStatus status, Severity severity, String responsible, String evidence, String actionsTaken, String observations) {}
