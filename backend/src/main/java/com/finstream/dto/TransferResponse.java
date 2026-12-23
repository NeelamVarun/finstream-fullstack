
package com.finstream.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record TransferResponse(
        UUID transactionId,
        String status,
        BigDecimal amount,
        String fromAccount,
        String toAccount,
        OffsetDateTime createdAt,
        String category,
        String description
) {}
