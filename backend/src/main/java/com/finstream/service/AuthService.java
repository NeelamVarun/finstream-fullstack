
package com.finstream.service;

import com.finstream.dto.*;
import com.finstream.entity.*;
import com.finstream.repository.*;
import com.finstream.security.JwtService;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;

@Service
public class AuthService {

    private final UserRepository users;
    private final AccountRepository accounts;
    private final TransactionRepository transactions;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(
            UserRepository users,
            AccountRepository accounts,
            TransactionRepository transactions,
            PasswordEncoder encoder,
            JwtService jwt) {
        this.users = users;
        this.accounts = accounts;
        this.transactions = transactions;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {

        if (users.existsByEmailIgnoreCase(request.email())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered");
        }

        User user = new User();

        user.setEmail(request.email().trim().toLowerCase());
        user.setFullName(request.fullName().trim());
        user.setPasswordHash(encoder.encode(request.password()));
        user.setMpinHash(encoder.encode(request.mpin()));

        // Public registration can only create customers
        user.setRole("CUSTOMER");

        user = users.save(user);

        Account account = new Account();

        account.setUser(user);
        account.setAccountNumber(generateAccountNumber());
        account.setAccountType("SAVINGS");
        account.setBalance(request.initialDeposit());
        account.setPerTxnLimit(new BigDecimal("100000.00"));
        account.setDailyTransferLimit(new BigDecimal("200000.00"));
        account.setStatus("ACTIVE");
        account.setKycStatus("PENDING");

        Account savedAccount = accounts.saveAndFlush(account);

        if (request.initialDeposit() != null && request.initialDeposit().compareTo(BigDecimal.ZERO) > 0) {
            BankTransaction openingTx = new BankTransaction();
            openingTx.setToAccount(savedAccount);
            openingTx.setAmount(request.initialDeposit());
            openingTx.setCategory("OPENING_BALANCE");
            openingTx.setDescription("Initial deposit");
            openingTx.setStatus("SETTLED");
            openingTx.setIdempotencyKey("opening-" + savedAccount.getId());
            transactions.save(openingTx);
        }

        return new AuthResponse(
                jwt.generate(user.getEmail(), user.getRole()),
                "Bearer",
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getRole());
    }

    public AuthResponse login(LoginRequest request) {

        User user = users.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"));

        if (!encoder.matches(request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password");
        }

        return new AuthResponse(
                jwt.generate(user.getEmail(), user.getRole()),
                "Bearer",
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getRole());
    }

    private String generateAccountNumber() {

        for (int i = 0; i < 10; i++) {

            String number = "1" + String.format(
                    "%011d",
                    java.util.concurrent.ThreadLocalRandom.current()
                            .nextLong(0, 100_000_000_000L));

            if (accounts.findByAccountNumber(number).isEmpty()) {
                return number;
            }
        }

        throw new IllegalStateException(
                "Could not allocate account number; retry registration");
    }
}
