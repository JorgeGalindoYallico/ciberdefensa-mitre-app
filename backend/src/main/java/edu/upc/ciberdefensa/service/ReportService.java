package edu.upc.ciberdefensa.service;

import com.lowagie.text.Document;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import edu.upc.ciberdefensa.domain.model.Incident;
import edu.upc.ciberdefensa.repository.IncidentRepository;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class ReportService {
    private final IncidentRepository incidentRepository;
    private final DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    public ReportService(IncidentRepository incidentRepository) {
        this.incidentRepository = incidentRepository;
    }

    public byte[] generateIncidentsPdf() {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document();
            PdfWriter.getInstance(document, out);
            document.open();
            document.add(new Paragraph("Reporte de Incidentes de Seguridad"));
            document.add(new Paragraph("Aplicación Web de Ciberdefensa Táctica basada en MITRE ATT&CK"));
            document.add(new Paragraph(" "));
            PdfPTable table = new PdfPTable(6);
            table.setWidthPercentage(100);
            for (String h : List.of("ID", "Título", "Severidad", "Estado", "Responsable", "Apertura")) table.addCell(h);
            for (Incident i : incidentRepository.findAll()) {
                table.addCell(String.valueOf(i.getId()));
                table.addCell(i.getTitle());
                table.addCell(String.valueOf(i.getSeverity()));
                table.addCell(String.valueOf(i.getStatus()));
                table.addCell(i.getResponsible() == null ? "-" : i.getResponsible());
                table.addCell(i.getOpenedAt() == null ? "-" : i.getOpenedAt().format(formatter));
            }
            document.add(table);
            document.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo generar el PDF", e);
        }
    }

    public byte[] generateIncidentsExcel() {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Incidentes");
            Row header = sheet.createRow(0);
            String[] columns = {"ID", "Título", "Severidad", "Estado", "Responsable", "Evidencia", "Acciones", "Observaciones", "Apertura", "Cierre", "Técnica MITRE"};
            for (int i = 0; i < columns.length; i++) header.createCell(i).setCellValue(columns[i]);
            int rowIdx = 1;
            for (Incident inc : incidentRepository.findAll()) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(inc.getId());
                row.createCell(1).setCellValue(inc.getTitle());
                row.createCell(2).setCellValue(String.valueOf(inc.getSeverity()));
                row.createCell(3).setCellValue(String.valueOf(inc.getStatus()));
                row.createCell(4).setCellValue(nullToBlank(inc.getResponsible()));
                row.createCell(5).setCellValue(nullToBlank(inc.getEvidence()));
                row.createCell(6).setCellValue(nullToBlank(inc.getActionsTaken()));
                row.createCell(7).setCellValue(nullToBlank(inc.getObservations()));
                row.createCell(8).setCellValue(inc.getOpenedAt() == null ? "" : inc.getOpenedAt().format(formatter));
                row.createCell(9).setCellValue(inc.getClosedAt() == null ? "" : inc.getClosedAt().format(formatter));
                String technique = inc.getAlert() != null && inc.getAlert().getMitreTechnique() != null ? inc.getAlert().getMitreTechnique().getTechniqueId() + " - " + inc.getAlert().getMitreTechnique().getTechniqueName() : "";
                row.createCell(10).setCellValue(technique);
            }
            for (int i = 0; i < columns.length; i++) sheet.autoSizeColumn(i);
            workbook.write(out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo generar el Excel", e);
        }
    }

    private String nullToBlank(String value) {
        return value == null ? "" : value;
    }
}
