
package com.finstream.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record AutoPayResponse(
        UUID id,
        String sourceAccountNumber,
        String destinationAccountNumber,
        BigDecimal amount,
        String frequency,
        LocalDate nextRunDate,
        String status,
        OffsetDateTime lastExecutedAt,
        String lastFailureReason
) {}
