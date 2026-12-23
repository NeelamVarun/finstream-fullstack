package com.finstream.service;

import com.finstream.dto.AccountResponse;
import com.finstream.entity.Account;
import com.finstream.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
public class AccountService {
	private final UserRepository users;
	private final AccountRepository accounts;

	public AccountService(UserRepository users, AccountRepository accounts) {
		this.users = users;
		this.accounts = accounts;
	}

	public List<AccountResponse> getMyAccounts(String email) {
		var user = users.findByEmailIgnoreCase(email)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
		return accounts.findByUser_Id(user.getId()).stream().map(this::toResponse).toList();
	}

	private AccountResponse toResponse(Account a) {
		return new AccountResponse(a.getAccountNumber(), a.getAccountType(), a.getBalance(), a.getCurrency(),
				a.getStatus(), a.getKycStatus(), a.getPerTxnLimit(), a.getDailyTransferLimit(),
				a.getUser().getMonthlyBudget(), a.isCardFrozen(), a.isOnlineTxnEnabled(),
				a.isAtmEnabled(), a.isPosEnabled(), a.isIntlEnabled());
	}

}
