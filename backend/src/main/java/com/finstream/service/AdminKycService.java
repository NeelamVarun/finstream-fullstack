
package com.finstream.service;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.finstream.dto.AdminKycResponse;
import com.finstream.entity.Account;
import com.finstream.repository.AccountRepository;

@Service
public class AdminKycService {

    private final AccountRepository accounts;

    public AdminKycService(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @Transactional(readOnly = true)
    public List<AdminKycResponse> getPendingApplications() {
        return accounts.findPendingKycAccounts()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AdminKycResponse approveKyc(UUID accountId) {
        Account account = findAccount(accountId);

        if (!"PENDING".equals(account.getKycStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only pending KYC applications can be approved"
            );
        }

        account.setKycStatus("APPROVED");

        return toResponse(account);
    }

    @Transactional
    public AdminKycResponse rejectKyc(UUID accountId) {
        Account account = findAccount(accountId);

        if (!"PENDING".equals(account.getKycStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only pending KYC applications can be rejected"
            );
        }

        account.setKycStatus("REJECTED");

        return toResponse(account);
    }

    private Account findAccount(UUID accountId) {
        return accounts.findById(accountId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found"
                ));
    }

    private AdminKycResponse toResponse(Account account) {
        return new AdminKycResponse(
                account.getId(),
                account.getUser().getId(),
                account.getUser().getFullName(),
                account.getUser().getEmail(),
                account.getAccountNumber(),
                account.getAccountType(),
                account.getBalance(),
                account.getStatus(),
                account.getKycStatus(),
                account.getCreatedAt()
        );
    }
}
