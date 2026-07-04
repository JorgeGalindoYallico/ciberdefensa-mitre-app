package edu.upc.ciberdefensa.web.dto;

import edu.upc.ciberdefensa.domain.enums.AssetCriticality;
import edu.upc.ciberdefensa.domain.enums.AssetStatus;
import jakarta.validation.constraints.NotBlank;

public record AssetRequest(@NotBlank String code, @NotBlank String name, String category, String owner, AssetCriticality criticality, AssetStatus status, String logicalLocation) {}
