package edu.upc.ciberdefensa.web;

import edu.upc.ciberdefensa.domain.model.TiChatbotMessage;
import edu.upc.ciberdefensa.service.TiChatbotService;
import edu.upc.ciberdefensa.web.dto.ChatbotQuestionRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/chatbot")
public class TiChatbotController {
    private final TiChatbotService chatbotService;

    public TiChatbotController(TiChatbotService chatbotService) {
        this.chatbotService = chatbotService;
    }

    @GetMapping("/messages")
    public List<TiChatbotMessage> messages() {
        return chatbotService.latestMessages();
    }

    @PostMapping("/ask")
    @PreAuthorize("hasAnyRole('ADMIN','ANALYST')")
    public TiChatbotMessage ask(@RequestBody ChatbotQuestionRequest request) {
        return chatbotService.ask(request.getMessage());
    }
}
