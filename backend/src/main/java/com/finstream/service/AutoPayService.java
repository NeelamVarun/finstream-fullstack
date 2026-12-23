
package com.finstream.service;

import com.finstream.dto.*;
import com.finstream.entity.*;
import com.finstream.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Service
public class AutoPayService {

    private final UserRepository users;
    private final AccountRepository accounts;
    private final AutoPayRepository repo;

    public AutoPayService(
            UserRepository u,
            AccountRepository a,
            AutoPayRepository r) {
        users = u;
        accounts = a;
        repo = r;
    }

    @Transactional(readOnly = true)
    public List<AutoPayResponse> list(String email) {
        return repo.findByUser_EmailIgnoreCaseOrderByCreatedAtDesc(email)
                .stream()
                .map(this::map)
                .toList();
    }

    @Transactional
    public AutoPayResponse create(String email, AutoPayRequest r) {

        User user = users.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        Account source = accounts.findByAccountNumber(r.sourceAccountNumber())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Source account not found"));

        if (source.getUser() == null
                || !source.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You do not own this account");
        }

        if (!"ACTIVE".equals(source.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Account is not active");
        }

        if (r.sourceAccountNumber().equals(r.destinationAccountNumber())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Choose a different destination account");
        }

        if (r.amount().scale() > 2
                || r.amount().compareTo(source.getPerTxnLimit()) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Amount exceeds allowed limit");
        }

        AutoPayInstruction a = new AutoPayInstruction();
        a.setUser(user);
        a.setSourceAccount(source);
        a.setDestinationAccountNumber(r.destinationAccountNumber());
        a.setAmount(r.amount());
        a.setFrequency(r.frequency());
        a.setNextRunDate(r.nextRunDate());

        return map(repo.save(a));
    }

    @Transactional
    public AutoPayResponse cancel(String email, UUID id) {

        AutoPayInstruction a = repo.findByIdAndUser_EmailIgnoreCase(id, email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "AutoPay instruction not found"));

        a.setStatus("CANCELLED");

        return map(a);
    }

    private AutoPayResponse map(AutoPayInstruction a) {
        return new AutoPayResponse(
                a.getId(),
                a.getSourceAccount().getAccountNumber(),
                a.getDestinationAccountNumber(),
                a.getAmount(),
                a.getFrequency(),
                a.getNextRunDate(),
                a.getStatus(),
                a.getLastExecutedAt(),
                a.getLastFailureReason()
        );
    }
}
