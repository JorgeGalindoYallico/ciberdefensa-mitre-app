package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.model.RawSecurityLog;
import edu.upc.ciberdefensa.service.LogIngestionService;
import edu.upc.ciberdefensa.web.dto.LogIngestionRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/logs")
public class LogController {
    private final LogIngestionService logIngestionService;

    public LogController(LogIngestionService logIngestionService) {
        this.logIngestionService = logIngestionService;
    }

    @GetMapping
    public List<RawSecurityLog> latest() {
        return logIngestionService.latestLogs();
    }

    @PostMapping("/ingest")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public Map<String, Object> ingest(@RequestBody LogIngestionRequest request) {
        return logIngestionService.ingest(request);
    }

    @GetMapping("/sample")
    public Map<String, String> sample() {
        return Map.of("sample", String.join("\n",
                "2026-06-29 22:15:04 AGENT-NET FW-EDGE-01 src=192.168.1.88 user=admin@colegio.edu.pe transferencia inusual hacia drive externo bytes_out=850000000",
                "2026-06-29 22:16:12 AGENT-OS WEB-INTRA-01 ip=190.12.44.8 user=director@colegio.edu.pe failed login credenciales incorrectas",
                "2026-06-29 22:17:30 AGENT-PROCESS SRV-ACA-01 user=usuario.demo powershell proceso sospechoso comprime base_datos_estudiantes.zip",
                "2026-06-29 22:18:50 AGENT-SYSTEM SRV-ACA-01 servicio backup ejecutado correctamente"));
    }
}
