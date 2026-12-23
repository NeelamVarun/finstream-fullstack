package com.finstream.dto;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
public record TransferRequest(@NotBlank String fromAccountNumber, @NotBlank String toAccountNumber,
                              @NotNull @DecimalMin("0.01") BigDecimal amount,
                              @NotBlank @Pattern(regexp="[0-9]{4}") String mpin,
                              @Size(max=255) String description) {}
