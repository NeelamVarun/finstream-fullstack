
package com.finstream.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record AdminKycResponse(
        UUID accountId,
        UUID userId,
        String customerName,
        String email,
        String accountNumber,
        String accountType,
        BigDecimal balance,
        String accountStatus,
        String kycStatus,
        OffsetDateTime createdAt
) {}
