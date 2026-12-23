package com.finstream.controller;
import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.finstream.dto.TransferRequest;
import com.finstream.dto.TransferResponse;
import com.finstream.service.TransferService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/transfers")
public class TransferController {
    private final TransferService service;
    public TransferController(TransferService service) { this.service = service; }
    @PostMapping public TransferResponse transfer(Authentication auth,
            @RequestHeader("X-Idempotency-Key") String key, @Valid @RequestBody TransferRequest request) {
        return service.transfer(auth.getName(), key, request);
    }
    @GetMapping("/history") public List<TransferResponse> history(Authentication auth) { return service.history(auth.getName()); }
}
