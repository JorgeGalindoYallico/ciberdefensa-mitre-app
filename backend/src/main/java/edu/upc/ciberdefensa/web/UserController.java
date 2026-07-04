package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.enums.RoleName;
import edu.upc.ciberdefensa.domain.model.AppUser;
import edu.upc.ciberdefensa.repository.UserRepository;
import edu.upc.ciberdefensa.service.ResourceNotFoundException;
import edu.upc.ciberdefensa.web.dto.RoleUpdateRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<AppUser> list() {
        return userRepository.findAll();
    }

    @PatchMapping("/{id}/roles")
    @PreAuthorize("hasRole('ADMIN')")
    public AppUser updateRoles(@PathVariable Long id, @RequestBody RoleUpdateRequest request) {
        AppUser user = userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        if (request.roles() != null && !request.roles().isEmpty()) {
            Set<RoleName> roles = new HashSet<>();
            request.roles().forEach(r -> roles.add(RoleName.valueOf(r.toUpperCase())));
            user.setRoles(roles);
        }
        if (request.enabled() != null) user.setEnabled(request.enabled());
        return userRepository.save(user);
    }
}
