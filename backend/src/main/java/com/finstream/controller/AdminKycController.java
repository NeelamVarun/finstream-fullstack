
package com.finstream.controller;

import com.finstream.dto.AdminKycResponse;
import com.finstream.service.AdminKycService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/kyc")
public class AdminKycController {

    private final AdminKycService adminKycService;

    public AdminKycController(AdminKycService adminKycService) {
        this.adminKycService = adminKycService;
    }

    @GetMapping("/pending")
    public List<AdminKycResponse> getPendingApplications() {
        return adminKycService.getPendingApplications();
    }

    @PutMapping("/{accountId}/approve")
    public AdminKycResponse approveKyc(@PathVariable UUID accountId) {
        return adminKycService.approveKyc(accountId);
    }

    @PutMapping("/{accountId}/reject")
    public AdminKycResponse rejectKyc(@PathVariable UUID accountId) {
        return adminKycService.rejectKyc(accountId);
    }
}
