package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.service.NotificationService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/webhooks/twilio")
public class TwilioWebhookController {
    private final NotificationService notificationService;

    public TwilioWebhookController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @PostMapping(value = "/whatsapp", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE, produces = MediaType.APPLICATION_XML_VALUE)
    public ResponseEntity<String> receiveWhatsapp(@RequestParam MultiValueMap<String, String> payload) {
        String from = firstNonBlank(payload.getFirst("From"), payload.getFirst("WaId"));
        String body = firstNonBlank(payload.getFirst("Body"), payload.getFirst("SmsMessageSid"));
        notificationService.recordIncomingWhatsapp(from, body);
        return ResponseEntity.ok("<Response></Response>");
    }

    private String firstNonBlank(String primary, String fallback) {
        if (primary != null && !primary.isBlank()) return primary;
        return fallback == null ? "" : fallback;
    }
}
