package edu.upc.ciberdefensa.repository;

import edu.upc.ciberdefensa.domain.model.TiChatbotMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TiChatbotMessageRepository extends JpaRepository<TiChatbotMessage, Long> {
    List<TiChatbotMessage> findTop80ByOrderByCreatedAtDesc();
}
