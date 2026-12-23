package com.finstream.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;

@Component
public class FraudMonitoringConsumer {
	private static final Logger log = LoggerFactory.getLogger(FraudMonitoringConsumer.class);

	@KafkaListener(topics = "${app.kafka.transaction-topic:txn-initiated}", groupId = "finstream-fraud-monitor")
	public void inspect(TransactionEvent event) {
		// Demo rule only: production fraud scoring needs calibrated rules, persistence,
		// alerting and review workflows.
		if (event.amount().compareTo(new BigDecimal("200000")) >= 0)
			log.warn("HIGH_VALUE_TRANSFER_REVIEW transactionId={} amount={}", event.transactionId(), event.amount());
		else
			log.info("Transaction event consumed: {}", event.transactionId());
	}
}
