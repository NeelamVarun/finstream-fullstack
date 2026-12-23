package com.finstream.messaging;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class KafkaTransactionPublisher {
	private final KafkaTemplate<String, TransactionEvent> kafka;
	private final String topic;

	public KafkaTransactionPublisher(KafkaTemplate<String, TransactionEvent> kafka,
			@Value("${app.kafka.transaction-topic:txn-initiated}") String topic) {
		this.kafka = kafka;
		this.topic = topic;
	}

	@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
	public void publish(TransactionEvent event) {
		kafka.send(topic, event.transactionId().toString(), event);
	}
}
