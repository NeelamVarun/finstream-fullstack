package com.finstream.dto;

public record AdminStatsResponse(
        long totalCustomers,
        long pendingKyc,
        long frozenAccounts,
        long verifiedKyc
) {}
