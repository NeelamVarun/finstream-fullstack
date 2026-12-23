package com.finstream.service;

import com.finstream.repository.AccountRepository;
import com.finstream.repository.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class AdminStatsService {

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;

    public AdminStatsService(
            UserRepository userRepository,
            AccountRepository accountRepository) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
    }

    public long getTotalCustomers() {
        return userRepository.countByRole("CUSTOMER");
    }

    public long getPendingKycCount() {
        return accountRepository.countByKycStatus("PENDING");
    }

    public long getFrozenAccountsCount() {
        return accountRepository.countByStatus("FROZEN");
    }

    public long getVerifiedKycCount() {
        return accountRepository.countVerifiedKycAccounts();
    }
}
