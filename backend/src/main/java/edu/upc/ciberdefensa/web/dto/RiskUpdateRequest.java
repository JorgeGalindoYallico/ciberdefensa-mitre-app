package edu.upc.ciberdefensa.web.dto;

import edu.upc.ciberdefensa.domain.enums.Severity;
import jakarta.validation.constraints.NotNull;

public record RiskUpdateRequest(@NotNull Severity severity, Integer riskScore) {}
