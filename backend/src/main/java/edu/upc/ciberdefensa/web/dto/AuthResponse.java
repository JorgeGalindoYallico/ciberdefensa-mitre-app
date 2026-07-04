package edu.upc.ciberdefensa.web.dto;

import java.util.Set;

public record AuthResponse(String token, String tokenType, Long userId, String name, String email, Set<String> roles) {}
