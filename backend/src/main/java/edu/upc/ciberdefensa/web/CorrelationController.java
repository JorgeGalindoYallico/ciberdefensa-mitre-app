package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.service.CorrelationService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/correlation")
public class CorrelationController {
    private final CorrelationService correlationService;

    public CorrelationController(CorrelationService correlationService) {
        this.correlationService = correlationService;
    }

    @GetMapping("/chains")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST','DIRECTOR')")
    public Map<String, Object> chains() {
        return correlationService.summary();
    }

    @PostMapping("/demo-chain")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public Map<String, Object> createDemoChain() {
        return correlationService.createDemoChain();
    }
}
