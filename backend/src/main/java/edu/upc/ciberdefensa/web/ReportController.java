package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.service.ReportService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final ReportService reportService;

    public ReportController(ReportService reportService) { this.reportService = reportService; }

    @GetMapping("/incidents.pdf")
    public ResponseEntity<byte[]> incidentsPdf() {
        byte[] data = reportService.generateIncidentsPdf();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename("reporte-incidentes.pdf").build().toString())
                .contentType(MediaType.APPLICATION_PDF)
                .body(data);
    }

    @GetMapping("/incidents.xlsx")
    public ResponseEntity<byte[]> incidentsExcel() {
        byte[] data = reportService.generateIncidentsExcel();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename("reporte-incidentes.xlsx").build().toString())
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }
}
