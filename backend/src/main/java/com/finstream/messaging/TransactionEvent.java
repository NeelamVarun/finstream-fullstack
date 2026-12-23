package com.finstream.messaging;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record TransactionEvent(UUID transactionId, String fromAccount, String toAccount, BigDecimal amount,
		Instant occurredAt) {
}
