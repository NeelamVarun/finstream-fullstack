
package com.finstream.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.finstream.entity.Account;
import com.finstream.entity.AutoPayInstruction;
import com.finstream.entity.BankTransaction;
import com.finstream.entity.LedgerEntry;
import com.finstream.messaging.TransactionEvent;
import com.finstream.repository.AccountRepository;
import com.finstream.repository.AutoPayRepository;
import com.finstream.repository.LedgerEntryRepository;
import com.finstream.repository.TransactionRepository;

import org.springframework.context.ApplicationEventPublisher;

@Service
public class AutoPayExecutionService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private final AutoPayRepository autoPays;
    private final AccountRepository accounts;
    private final TransactionRepository transactions;
    private final LedgerEntryRepository ledger;
    private final ApplicationEventPublisher events;

    public AutoPayExecutionService(
            AutoPayRepository autoPays,
            AccountRepository accounts,
            TransactionRepository transactions,
            LedgerEntryRepository ledger,
            ApplicationEventPublisher events) {
        this.autoPays = autoPays;
        this.accounts = accounts;
        this.transactions = transactions;
        this.ledger = ledger;
        this.events = events;
    }

    @Transactional
    public void execute(UUID instructionId) {

        AutoPayInstruction instruction = autoPays.findByIdForUpdate(instructionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "AutoPay instruction not found"));

        LocalDate today = LocalDate.now(ZONE);

        if (!"ACTIVE".equals(instruction.getStatus())
                || instruction.getNextRunDate().isAfter(today)) {
            return;
        }

        String sourceNumber = instruction.getSourceAccount().getAccountNumber();
        String destinationNumber = instruction.getDestinationAccountNumber();

        if (sourceNumber.equals(destinationNumber)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Source and destination must differ");
        }

        String first = sourceNumber.compareTo(destinationNumber) <= 0
                ? sourceNumber : destinationNumber;

        String second = first.equals(sourceNumber)
                ? destinationNumber : sourceNumber;

        Account a1 = accounts.findByAccountNumberForUpdate(first)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found: " + first));

        Account a2 = accounts.findByAccountNumberForUpdate(second)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found: " + second));

        Account source = a1.getAccountNumber().equals(sourceNumber) ? a1 : a2;
        Account destination = source == a1 ? a2 : a1;

        if (source.getUser() == null
                || !source.getUser().getId().equals(instruction.getUser().getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "AutoPay source account ownership mismatch");
        }

        if (!"ACTIVE".equals(source.getStatus())
                || !"ACTIVE".equals(destination.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Both accounts must be active");
        }

        if ("PENDING".equals(source.getKycStatus())
                || "REJECTED".equals(source.getKycStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Source account KYC is not verified");
        }

        BigDecimal amount = instruction.getAmount();

        if (amount == null || amount.scale() > 2
                || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid AutoPay amount");
        }

        if (amount.compareTo(source.getPerTxnLimit()) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Amount exceeds per-transaction limit");
        }

        String idempotencyKey = "AUTOPAY-" + instruction.getId()
                + "-" + instruction.getNextRunDate();

        if (transactions.findByIdempotencyKey(idempotencyKey).isPresent()) {
            advanceSchedule(instruction, today);
            return;
        }

        if (source.getBalance().compareTo(amount) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Insufficient balance");
        }

        source.setBalance(source.getBalance().subtract(amount));
        destination.setBalance(destination.getBalance().add(amount));

        BankTransaction tx = new BankTransaction();
        tx.setFromAccount(source);
        tx.setToAccount(destination);
        tx.setAmount(amount);
        tx.setCategory("AUTOPAY");
        tx.setDescription("Scheduled AutoPay payment");
        tx.setStatus("SETTLED");
        tx.setIdempotencyKey(idempotencyKey);

        transactions.save(tx);

        LedgerEntry debit = new LedgerEntry();
        debit.setTransaction(tx);
        debit.setAccount(source);
        debit.setEntryType("DEBIT");
        debit.setAmount(amount);
        debit.setBalanceAfter(source.getBalance());
        ledger.save(debit);

        LedgerEntry credit = new LedgerEntry();
        credit.setTransaction(tx);
        credit.setAccount(destination);
        credit.setEntryType("CREDIT");
        credit.setAmount(amount);
        credit.setBalanceAfter(destination.getBalance());
        ledger.save(credit);

        events.publishEvent(new TransactionEvent(
                tx.getId(),
                source.getAccountNumber(),
                destination.getAccountNumber(),
                amount,
                Instant.now()
        ));

        advanceSchedule(instruction, today);
        instruction.setLastExecutedAt(OffsetDateTime.now(ZONE));
        instruction.setLastFailureReason(null);
    }

    private void advanceSchedule(
            AutoPayInstruction instruction, LocalDate today) {

        switch (instruction.getFrequency()) {
            case "ONCE" ->
                instruction.setStatus("COMPLETED");

            case "DAILY" ->
                instruction.setNextRunDate(
                        instruction.getNextRunDate().plusDays(1));

            case "WEEKLY" ->
                instruction.setNextRunDate(
                        instruction.getNextRunDate().plusWeeks(1));

            case "MONTHLY" ->
                instruction.setNextRunDate(
                        instruction.getNextRunDate().plusMonths(1));

            default ->
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Unsupported AutoPay frequency");
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordFailure(UUID instructionId, String reason) {
        autoPays.findByIdForUpdate(instructionId).ifPresent(instruction -> {
            if ("ACTIVE".equals(instruction.getStatus())) {
                String message = reason == null ? "Unknown error" : reason;
                instruction.setLastFailureReason(
                        message.substring(0, Math.min(message.length(), 500)));
            }
        });
    }
}
