package com.finstream.controller;
import com.finstream.dto.*;
import com.finstream.service.BeneficiaryService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/beneficiaries")
public class BeneficiaryController {
    private final BeneficiaryService service;
    public BeneficiaryController(BeneficiaryService service) { this.service = service; }
    @GetMapping public List<BeneficiaryResponse> list(Authentication auth) { return service.list(auth.getName()); }
    @PostMapping public BeneficiaryResponse add(Authentication auth, @Valid @RequestBody BeneficiaryRequest request) {
        return service.add(auth.getName(), request);
    }
}
