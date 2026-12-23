
package com.finstream.service;

import com.finstream.dto.*;
import com.finstream.entity.*;
import com.finstream.repository.*;
import com.finstream.messaging.TransactionEvent;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;

@Service
public class TransferService {

    private final UserRepository users;
    private final AccountRepository accounts;
    private final TransactionRepository transactions;
    private final LedgerEntryRepository ledger;
    private final PasswordEncoder encoder;
    private final ApplicationEventPublisher events;

    public TransferService(
            UserRepository users,
            AccountRepository accounts,
            TransactionRepository transactions,
            LedgerEntryRepository ledger,
            PasswordEncoder encoder,
            ApplicationEventPublisher events) {
        this.users = users;
        this.accounts = accounts;
        this.transactions = transactions;
        this.ledger = ledger;
        this.encoder = encoder;
        this.events = events;
    }

    @Transactional
    public TransferResponse transfer(
            String email,
            String idempotencyKey,
            TransferRequest request) {

        if (idempotencyKey == null || idempotencyKey.isBlank()
                || idempotencyKey.length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A valid X-Idempotency-Key header is required");
        }

        var previous = transactions.findByIdempotencyKey(idempotencyKey);

        if (previous.isPresent()) {
            var t = previous.get();

            if (t.getFromAccount() == null
                    || !t.getFromAccount().getUser().getEmail().equalsIgnoreCase(email)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Idempotency key already used");
            }

            return response(t);
        }

        User user = users.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        // Lock accounts in deterministic order to reduce deadlock risk.
        String first = request.fromAccountNumber()
                .compareTo(request.toAccountNumber()) <= 0
                        ? request.fromAccountNumber()
                        : request.toAccountNumber();

        String second = first.equals(request.fromAccountNumber())
                ? request.toAccountNumber()
                : request.fromAccountNumber();

        Account a1 = accounts.findByAccountNumberForUpdate(first)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found: " + first));

        Account a2 = accounts.findByAccountNumberForUpdate(second)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found: " + second));

        Account source = a1.getAccountNumber()
                .equals(request.fromAccountNumber()) ? a1 : a2;

        Account destination = source == a1 ? a2 : a1;
        
        if (source.getUser() == null
                || !source.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You do not own the source account");
        }

        if (source.getId().equals(destination.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Source and destination must be different");
        }

        if (!"ACTIVE".equals(source.getStatus())
                || !"ACTIVE".equals(destination.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Both accounts must be active");
        }

        if ("PENDING".equals(source.getKycStatus()) || "REJECTED".equals(source.getKycStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Source account KYC is not verified");
        }

        if (request.amount().scale() > 2
                || request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Amount must be positive with at most two decimals");
        }

        if (request.amount().compareTo(source.getPerTxnLimit()) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Amount exceeds per-transaction limit");
        }

        if (source.getBalance().compareTo(request.amount()) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Insufficient balance");
        }

        if (!encoder.matches(request.mpin(), user.getMpinHash())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Incorrect MPIN");
        }

        // Update account balances.
        source.setBalance(source.getBalance().subtract(request.amount()));
        destination.setBalance(destination.getBalance().add(request.amount()));

        // Create transaction.
        BankTransaction tx = new BankTransaction();
        tx.setFromAccount(source);
        tx.setToAccount(destination);
        tx.setAmount(request.amount());
        tx.setCategory("TRANSFER");
        tx.setDescription(request.description());
        tx.setStatus("SETTLED");
        tx.setIdempotencyKey(idempotencyKey);

        transactions.save(tx);

        // Record debit ledger entry.
        LedgerEntry debit = new LedgerEntry();
        debit.setTransaction(tx);
        debit.setAccount(source);
        debit.setEntryType("DEBIT");
        debit.setAmount(request.amount());
        debit.setBalanceAfter(source.getBalance());
        ledger.save(debit);

        // Record credit ledger entry.
        LedgerEntry credit = new LedgerEntry();
        credit.setTransaction(tx);
        credit.setAccount(destination);
        credit.setEntryType("CREDIT");
        credit.setAmount(request.amount());
        credit.setBalanceAfter(destination.getBalance());
        ledger.save(credit);

        // Publish application event.
        // Kafka publisher sends it after the database transaction commits.
        TransactionEvent event = new TransactionEvent(
                tx.getId(),
                source.getAccountNumber(),
                destination.getAccountNumber(),
                request.amount(),
                Instant.now()
        );

        events.publishEvent(event);

        return response(tx);
    }

    private TransferResponse response(BankTransaction t) {
        return new TransferResponse(
                t.getId(),
                t.getStatus(),
                t.getAmount(),
                t.getFromAccount() != null
                        ? t.getFromAccount().getAccountNumber() : null,
                t.getToAccount() != null
                        ? t.getToAccount().getAccountNumber() : null,
                t.getCreatedAt(),
                t.getCategory(),
                t.getDescription()
        );
    }

    @Transactional(readOnly = true)
    public java.util.List<TransferResponse> history(String email) {
        User user = users.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        var owned = accounts.findByUser_Id(user.getId());

        return owned.stream()
                .flatMap(a -> transactions
                        .findTop50ByFromAccount_AccountNumberOrToAccount_AccountNumberOrderByCreatedAtDesc(
                                a.getAccountNumber(), a.getAccountNumber())
                        .stream())
                .distinct()
                .map(this::response)
                .toList();
    }
}
