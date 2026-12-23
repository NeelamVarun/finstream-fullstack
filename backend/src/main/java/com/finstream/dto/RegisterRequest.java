package com.finstream.dto;
import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
public record RegisterRequest(@NotBlank @Email String email, @NotBlank @Size(min=2,max=120) String fullName,
                              @NotBlank @Size(min=8,max=72) String password,
                              @NotBlank @Pattern(regexp="[0-9]{4}") String mpin,@NotNull
                              @DecimalMin("1000.00")
                              @DecimalMax("100000.00")
                              BigDecimal initialDeposit) {}
