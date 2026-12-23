
package com.finstream.messaging;

import java.math.BigDecimal;

public record TransactionNotification(
        BigDecimal amount,
        String message
) {
}
