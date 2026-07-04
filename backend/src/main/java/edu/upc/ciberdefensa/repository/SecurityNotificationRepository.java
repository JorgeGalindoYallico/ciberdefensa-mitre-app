package edu.upc.ciberdefensa.repository;

import edu.upc.ciberdefensa.domain.enums.NotificationChannel;
import edu.upc.ciberdefensa.domain.enums.NotificationStatus;
import edu.upc.ciberdefensa.domain.enums.Severity;
import edu.upc.ciberdefensa.domain.model.SecurityNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface SecurityNotificationRepository extends JpaRepository<SecurityNotification, Long> {
    List<SecurityNotification> findTop50ByOrderByCreatedAtDesc();
    Optional<SecurityNotification> findFirstByRecipientOrderByCreatedAtDesc(String recipient);
    long countByStatus(NotificationStatus status);
    long countByChannel(NotificationChannel channel);
    long countBySeverity(Severity severity);

    @Query("select n.status, count(n) from SecurityNotification n group by n.status")
    List<Object[]> countGroupedByStatus();

    @Query("select n.channel, count(n) from SecurityNotification n group by n.channel")
    List<Object[]> countGroupedByChannel();
}
