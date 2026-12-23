
package com.finstream.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import com.finstream.entity.Account;
import com.finstream.repository.AccountRepository;

@Component
public class TransactionNotificationConsumer {

    private static final Logger log =
            LoggerFactory.getLogger(TransactionNotificationConsumer.class);

    private final AccountRepository accountRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public TransactionNotificationConsumer(
            AccountRepository accountRepository,
            SimpMessagingTemplate messagingTemplate) {
        this.accountRepository = accountRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @KafkaListener(
            topics = "${app.kafka.transaction-topic:txn-initiated}",
            groupId = "finstream-notification"
    )
    public void sendNotification(TransactionEvent event) {

        log.info("NOTIFICATION_EVENT_RECEIVED transactionId={}",
                event.transactionId());

        accountRepository.findByAccountNumberWithUser(event.fromAccount())
                .ifPresentOrElse(
                        account -> sendToUser(
                                account,
                                event.amount(),
                                "Your transaction was successful."
                        ),
                        () -> log.warn("Source account not found: {}",
                                event.fromAccount())
                );

        if (event.toAccount() != null) {
            accountRepository.findByAccountNumberWithUser(event.toAccount())
                    .ifPresentOrElse(
                            account -> sendToUser(
                                    account,
                                    event.amount(),
                                    "You received a transfer."
                            ),
                            () -> log.warn("Destination account not found: {}",
                                    event.toAccount())
                    );
        }
    }

    private void sendToUser(
            Account account,
            java.math.BigDecimal amount,
            String message) {

        String email = account.getUser().getEmail();

        TransactionNotification notification =
                new TransactionNotification(amount, message);

        log.info("SENDING_NOTIFICATION user={} amount={}", email, amount);

        messagingTemplate.convertAndSendToUser(
                email,
                "/queue/notifications",
                notification
        );

        log.info("NOTIFICATION_SEND_COMPLETED user={}", email);
    }
}
