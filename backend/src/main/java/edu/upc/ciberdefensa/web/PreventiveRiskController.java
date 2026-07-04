package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.service.PreventiveRiskIndexService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/preventive-risk")
public class PreventiveRiskController {
    private final PreventiveRiskIndexService preventiveRiskIndexService;

    public PreventiveRiskController(PreventiveRiskIndexService preventiveRiskIndexService) {
        this.preventiveRiskIndexService = preventiveRiskIndexService;
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        return preventiveRiskIndexService.summary();
    }
}
