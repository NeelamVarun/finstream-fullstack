package com.finstream.controller;

import com.finstream.entity.Account;
import com.finstream.repository.AccountRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/customers")
public class AdminCustomerController {

    private final AccountRepository accounts;

    public AdminCustomerController(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<AdminCustomerResponse> listCustomers() {
        return accounts.findAllCustomerAccounts().stream()
                .map(this::toResponse)
                .toList();
    }

    @PutMapping("/{accountId}/status")
    @Transactional
    public AdminCustomerResponse updateAccountStatus(
            @PathVariable UUID accountId,
            @RequestBody Map<String, String> body) {
        Account account = accounts.findById(accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));

        String status = body.getOrDefault("status", "");
        if (!"ACTIVE".equals(status) && !"FROZEN".equals(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be ACTIVE or FROZEN");
        }

        account.setStatus(status);
        return toResponse(account);
    }

    private AdminCustomerResponse toResponse(Account a) {
        return new AdminCustomerResponse(
                a.getId(),
                a.getUser().getId(),
                a.getUser().getFullName(),
                a.getUser().getEmail(),
                a.getAccountNumber(),
                a.getAccountType(),
                a.getBalance(),
                a.getStatus(),
                a.getKycStatus(),
                a.isCardFrozen(),
                a.getPerTxnLimit(),
                a.getDailyTransferLimit(),
                a.getCreatedAt()
        );
    }

    public record AdminCustomerResponse(
            UUID accountId,
            UUID userId,
            String customerName,
            String email,
            String accountNumber,
            String accountType,
            BigDecimal balance,
            String status,
            String kycStatus,
            boolean cardFrozen,
            BigDecimal perTxnLimit,
            BigDecimal dailyTransferLimit,
            OffsetDateTime createdAt
    ) {}
}
