
package com.finstream.service;

import com.finstream.entity.Account;
import com.finstream.entity.BankTransaction;
import com.finstream.entity.LedgerEntry;
import com.finstream.messaging.TransactionEvent;
import com.finstream.repository.AccountRepository;
import com.finstream.repository.LedgerEntryRepository;
import com.finstream.repository.TransactionRepository;
import com.finstream.repository.UserRepository;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class PurchaseSimulatorService {

    private final UserRepository users;
    private final AccountRepository accounts;
    private final TransactionRepository transactions;
    private final LedgerEntryRepository ledger;
    private final ApplicationEventPublisher eventPublisher;

    private static final Map<String, long[]> AMOUNT_RANGES = Map.of(
        "Shopping", new long[]{199, 4999},
        "Food", new long[]{99, 1499},
        "Travel", new long[]{250, 4999},
        "Bills", new long[]{300, 5000},
        "Subscriptions", new long[]{99, 999}
    );

    public PurchaseSimulatorService(
            UserRepository users,
            AccountRepository accounts,
            TransactionRepository transactions,
            LedgerEntryRepository ledger,
            ApplicationEventPublisher eventPublisher) {

        this.users = users;
        this.accounts = accounts;
        this.transactions = transactions;
        this.ledger = ledger;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public BankTransaction simulatePurchase(String email, String category) {

        long[] range = AMOUNT_RANGES.get(category);

        if (range == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Invalid purchase category");
        }

        var user = users.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "User not found"));

        // Find and lock the user's account.
        Account account = accounts.findByUserIdForUpdate(user.getId())
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "No bank account found"));

        if (!"ACTIVE".equals(account.getStatus())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "Account is not active");
        }

        long minimum = range[0];
        long maximum = Math.min(
            range[1],
            account.getPerTxnLimit().longValue()
        );

        if (maximum < minimum) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Account transaction limit is too low for this category");
        }

        long randomAmount = ThreadLocalRandom.current()
            .nextLong(minimum, maximum + 1);

        BigDecimal amount = BigDecimal.valueOf(randomAmount)
            .setScale(2, RoundingMode.HALF_UP);

        if (account.getBalance().compareTo(amount) < 0) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "Insufficient account balance");
        }

        // Deduct purchase amount.
        account.setBalance(account.getBalance().subtract(amount));

        BankTransaction transaction = new BankTransaction();
        transaction.setFromAccount(account);
        transaction.setAmount(amount);
        transaction.setCategory(category);
        transaction.setDescription(category + " purchase");
        transaction.setStatus("SETTLED");
        transaction.setIdempotencyKey(UUID.randomUUID().toString());

        transactions.save(transaction);

        // Record debit in the ledger.
        LedgerEntry entry = new LedgerEntry();
        entry.setTransaction(transaction);
        entry.setAccount(account);
        entry.setEntryType("DEBIT");
        entry.setAmount(amount);
        entry.setBalanceAfter(account.getBalance());

        ledger.save(entry);

        // Publish an application event.
        // Kafka publisher sends it only after database commit.
        TransactionEvent event = new TransactionEvent(
            transaction.getId(),
            account.getAccountNumber(),
            null,
            amount,
            Instant.now()
        );

        eventPublisher.publishEvent(event);

        return transaction;
    }
}
