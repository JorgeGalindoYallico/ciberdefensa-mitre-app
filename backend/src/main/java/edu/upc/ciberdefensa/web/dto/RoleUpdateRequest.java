package edu.upc.ciberdefensa.web.dto;

import java.util.Set;

public record RoleUpdateRequest(Set<String> roles, Boolean enabled) {}
