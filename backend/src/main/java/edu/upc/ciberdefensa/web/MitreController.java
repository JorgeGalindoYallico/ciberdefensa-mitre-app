package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.model.DetectionRule;
import edu.upc.ciberdefensa.domain.model.MitreTechnique;
import edu.upc.ciberdefensa.repository.DetectionRuleRepository;
import edu.upc.ciberdefensa.repository.MitreTechniqueRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mitre")
public class MitreController {
    private final MitreTechniqueRepository techniqueRepository;
    private final DetectionRuleRepository ruleRepository;

    public MitreController(MitreTechniqueRepository techniqueRepository, DetectionRuleRepository ruleRepository) {
        this.techniqueRepository = techniqueRepository;
        this.ruleRepository = ruleRepository;
    }

    @GetMapping("/techniques")
    public List<MitreTechnique> techniques() { return techniqueRepository.findByActiveTrueOrderByTacticNameAscTechniqueNameAsc(); }

    @PostMapping("/techniques")
    @PreAuthorize("hasRole('ADMIN')")
    public MitreTechnique createTechnique(@RequestBody MitreTechnique technique) { return techniqueRepository.save(technique); }

    @GetMapping("/rules")
    public List<DetectionRule> rules() { return ruleRepository.findAll(); }

    @PostMapping("/rules")
    @PreAuthorize("hasRole('ADMIN')")
    public DetectionRule createRule(@RequestBody DetectionRule rule) { return ruleRepository.save(rule); }
}
