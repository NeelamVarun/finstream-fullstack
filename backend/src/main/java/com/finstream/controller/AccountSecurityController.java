package com.finstream.controller;

import com.finstream.entity.Account;
import com.finstream.entity.User;
import com.finstream.repository.AccountRepository;
import com.finstream.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/accounts")
public class AccountSecurityController {
    private static final BigDecimal MAX_PER_TXN_LIMIT = new BigDecimal("500000");
    private static final BigDecimal MAX_DAILY_LIMIT = new BigDecimal("1000000");

    private final UserRepository users;
    private final AccountRepository accounts;
    private final PasswordEncoder passwordEncoder;

    public AccountSecurityController(UserRepository u, AccountRepository a, PasswordEncoder p) {
        this.users = u;
        this.accounts = a;
        this.passwordEncoder = p;
    }

    private User requireUser(Authentication auth) {
        return users.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private Account requireOwnedAccount(User user, String number) {
        var account = accounts.findByAccountNumberForUpdate(number)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        if (account.getUser() == null || !account.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your account");
        }
        return account;
    }

    @PutMapping("/{number}/status")
    @Transactional
    public Map<String, String> updateStatus(Authentication auth, @PathVariable String number,
                                            @RequestBody Map<String, String> body) {
        var user = requireUser(auth);
        var account = requireOwnedAccount(user, number);
        String status = body.getOrDefault("status", "");
        if (!status.equals("ACTIVE") && !status.equals("FROZEN")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be ACTIVE or FROZEN");
        }
        account.setStatus(status);
        return Map.of("accountNumber", number, "status", status);
    }

    @PutMapping("/{number}/card-controls")
    @Transactional
    public Map<String, Object> updateCardControls(Authentication auth, @PathVariable String number,
                                                  @RequestBody Map<String, Boolean> body) {
        var user = requireUser(auth);
        var account = requireOwnedAccount(user, number);

        if (body.containsKey("cardFrozen")) account.setCardFrozen(Boolean.TRUE.equals(body.get("cardFrozen")));
        if (body.containsKey("onlineTxnEnabled")) account.setOnlineTxnEnabled(Boolean.TRUE.equals(body.get("onlineTxnEnabled")));
        if (body.containsKey("atmEnabled")) account.setAtmEnabled(Boolean.TRUE.equals(body.get("atmEnabled")));
        if (body.containsKey("posEnabled")) account.setPosEnabled(Boolean.TRUE.equals(body.get("posEnabled")));
        if (body.containsKey("intlEnabled")) account.setIntlEnabled(Boolean.TRUE.equals(body.get("intlEnabled")));

        return Map.of(
                "accountNumber", number,
                "cardFrozen", account.isCardFrozen(),
                "onlineTxnEnabled", account.isOnlineTxnEnabled(),
                "atmEnabled", account.isAtmEnabled(),
                "posEnabled", account.isPosEnabled(),
                "intlEnabled", account.isIntlEnabled()
        );
    }

    @PutMapping("/{number}/limits")
    @Transactional
    public Map<String, Object> updateLimits(Authentication auth, @PathVariable String number,
                                            @RequestBody Map<String, BigDecimal> body) {
        var user = requireUser(auth);
        var account = requireOwnedAccount(user, number);

        BigDecimal perTxn = body.get("perTxnLimit");
        BigDecimal daily = body.get("dailyTransferLimit");
        if (perTxn == null || daily == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Both perTxnLimit and dailyTransferLimit are required");
        }
        if (perTxn.compareTo(BigDecimal.ONE) < 0 || perTxn.compareTo(MAX_PER_TXN_LIMIT) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Per-transaction limit must be between ₹1 and ₹5,00,000");
        }
        if (daily.compareTo(perTxn) < 0 || daily.compareTo(MAX_DAILY_LIMIT) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Daily limit must be at least the per-transaction limit and at most ₹10,00,000");
        }

        account.setPerTxnLimit(perTxn);
        account.setDailyTransferLimit(daily);

        return Map.of(
                "accountNumber", number,
                "perTxnLimit", account.getPerTxnLimit(),
                "dailyTransferLimit", account.getDailyTransferLimit()
        );
    }

    @PostMapping("/{number}/verify-mpin")
    public Map<String, Boolean> verifyMpin(Authentication auth, @PathVariable String number,
                                           @RequestBody Map<String, String> body) {
        var user = requireUser(auth);
        var account = accounts.findByAccountNumber(number)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        if (account.getUser() == null || !account.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your account");
        }

        String mpin = body.getOrDefault("mpin", "");
        if (!passwordEncoder.matches(mpin, user.getMpinHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid MPIN");
        }
        return Map.of("verified", true);
    }
}
