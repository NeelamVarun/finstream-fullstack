package com.finstream.controller;
import com.finstream.dto.AccountResponse;
import com.finstream.service.AccountService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/accounts")
public class AccountController {
    private final AccountService service;
    public AccountController(AccountService service) { this.service = service; }
    @GetMapping("/me") public List<AccountResponse> mine(Authentication auth) { return service.getMyAccounts(auth.getName()); }
}
