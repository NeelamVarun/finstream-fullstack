package com.finstream.dto;

import java.math.BigDecimal;

public record AccountResponse(
        String accountNumber,
        String accountType,
        BigDecimal balance,
        String currency,
        String status,
        String kycStatus,
        BigDecimal perTxnLimit,
        BigDecimal dailyTransferLimit,
        BigDecimal monthlyBudget,
        boolean cardFrozen,
        boolean onlineTxnEnabled,
        boolean atmEnabled,
        boolean posEnabled,
        boolean intlEnabled
) {}
