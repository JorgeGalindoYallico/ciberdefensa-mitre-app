package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.enums.RoleName;
import edu.upc.ciberdefensa.domain.model.AppUser;
import edu.upc.ciberdefensa.domain.model.FailedAuthLog;
import edu.upc.ciberdefensa.repository.FailedAuthLogRepository;
import edu.upc.ciberdefensa.repository.UserRepository;
import edu.upc.ciberdefensa.security.JwtService;
import edu.upc.ciberdefensa.web.dto.AuthResponse;
import edu.upc.ciberdefensa.web.dto.LoginRequest;
import edu.upc.ciberdefensa.web.dto.RegisterRequest;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final FailedAuthLogRepository failedAuthLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(AuthenticationManager authenticationManager, UserRepository userRepository,
                          FailedAuthLogRepository failedAuthLogRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.failedAuthLogRepository = failedAuthLogRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        try {
            String email = request.email() == null ? "" : request.email().trim().toLowerCase();
            authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, request.password()));
            AppUser user = userRepository.findByEmail(email).orElseThrow();
            String token = jwtService.generateToken(user);
            return ResponseEntity.ok(toResponse(user, token));
        } catch (Exception ex) {
            FailedAuthLog log = new FailedAuthLog();
            log.setEmail(request.email() == null ? "" : request.email().trim().toLowerCase());
            log.setIpAddress(httpRequest.getRemoteAddr());
            log.setUserAgent(httpRequest.getHeader("User-Agent"));
            log.setReason("Credenciales incorrectas o usuario no autorizado");
            failedAuthLogRepository.save(log);
            throw new BadCredentialsException("Credenciales incorrectas");
        }
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        String email = request.email() == null ? "" : request.email().trim().toLowerCase();
        String name = request.name() == null ? "" : request.name().trim();

        if (email.isBlank() || name.isBlank()) {
            throw new IllegalArgumentException("Complete nombres, apellidos y correo institucional.");
        }
        if (userRepository.existsByEmail(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).build();
        }

        try {
            RoleName role = parseRole(request.role());
            AppUser user = new AppUser(name, email, passwordEncoder.encode(request.password()), Set.of(role));
            AppUser saved = userRepository.save(user);
            return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(saved, jwtService.generateToken(saved)));
        } catch (DataIntegrityViolationException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).build();
        }
    }

    private RoleName parseRole(String value) {
        if (value == null || value.isBlank()) return RoleName.VIEWER;
        String normalized = value.trim().toUpperCase()
                .replace("ROL:", "")
                .replace("ADMINISTRADOR TI", "ADMIN")
                .replace("DIRECTOR DEL COLEGIO", "DIRECTOR")
                .replace(" ", "_");
        if (normalized.contains("ADMIN")) return RoleName.ADMIN;
        if (normalized.contains("DIRECTOR")) return RoleName.DIRECTOR;
        try { return RoleName.valueOf(normalized); } catch (Exception e) { return RoleName.VIEWER; }
    }

    private AuthResponse toResponse(AppUser user, String token) {
        Set<String> roles = user.getRoles().stream().map(Enum::name).collect(Collectors.toSet());
        return new AuthResponse(token, "Bearer", user.getId(), user.getName(), user.getEmail(), roles);
    }
}
