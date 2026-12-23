package com.finstream.dto;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
public record AutoPayRequest(@NotBlank String sourceAccountNumber, @NotBlank String destinationAccountNumber,
 @NotNull @DecimalMin("1.00") BigDecimal amount, @Pattern(regexp="ONCE|DAILY|WEEKLY|MONTHLY") String frequency,
 @NotNull @FutureOrPresent LocalDate nextRunDate) {}
