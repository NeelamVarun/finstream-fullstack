package com.finstream.dto;
import java.util.UUID;
public record BeneficiaryResponse(UUID id, String beneficiaryName, String accountNumber,
                                  String bankName, String ifscCode, String nickname, boolean favorite) {}
