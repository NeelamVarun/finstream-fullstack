package com.finstream.dto;
import jakarta.validation.constraints.*;
public record BeneficiaryRequest(@NotBlank String beneficiaryName, @NotBlank String accountNumber,
                                 String bankName, String ifscCode, String nickname) {}
