package com.finstream.controller;

import com.finstream.dto.AdminStatsResponse;
import com.finstream.service.AdminStatsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/stats")
public class AdminStatsController {

    private final AdminStatsService adminStatsService;

    public AdminStatsController(AdminStatsService adminStatsService) {
        this.adminStatsService = adminStatsService;
    }

    @GetMapping
    public AdminStatsResponse getDashboardStats() {
        return new AdminStatsResponse(
                adminStatsService.getTotalCustomers(),
                adminStatsService.getPendingKycCount(),
                adminStatsService.getFrozenAccountsCount(),
                adminStatsService.getVerifiedKycCount()
        );
    }
}
