package com.finstream.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "accounts")
public class Account {
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "user_id")
	private User user;
	@Column(name = "account_number", nullable = false, unique = true)
	private String accountNumber;
	@Column(name = "account_type", nullable = false)
	private String accountType = "SAVINGS";
	@Column(nullable = false)
	private BigDecimal balance = BigDecimal.ZERO;
	@Column(name = "per_txn_limit", nullable = false)
	private BigDecimal perTxnLimit;
	@Column(name = "daily_transfer_limit", nullable = false)
	private BigDecimal dailyTransferLimit;
	@Column(nullable = false)
	private String status = "ACTIVE";
	@Column(name = "kyc_status", nullable = false)
	private String kycStatus = "PENDING";
	@Version
	private Long version = 0L;
	@Column(nullable = false)
	private String currency = "INR";
	@Column(name = "card_frozen", nullable = false)
	private boolean cardFrozen = false;
	@Column(name = "online_txn_enabled", nullable = false)
	private boolean onlineTxnEnabled = true;
	@Column(name = "atm_enabled", nullable = false)
	private boolean atmEnabled = true;
	@Column(name = "pos_enabled", nullable = false)
	private boolean posEnabled = true;
	@Column(name = "intl_enabled", nullable = false)
	private boolean intlEnabled = false;
	@Column(name = "created_at")
	private OffsetDateTime createdAt;
	@Column(name = "updated_at")
	private OffsetDateTime updatedAt;

	@PrePersist
	void onCreate() {
		createdAt = OffsetDateTime.now();
		updatedAt = createdAt;
	}

	@PreUpdate
	void onUpdate() {
		updatedAt = OffsetDateTime.now();
	}

	public UUID getId() {
		return id;
	}

	public User getUser() {
		return user;
	}

	public String getAccountNumber() {
		return accountNumber;
	}

	public BigDecimal getBalance() {
		return balance;
	}

	public BigDecimal getPerTxnLimit() {
		return perTxnLimit;
	}

	public BigDecimal getDailyTransferLimit() {
		return dailyTransferLimit;
	}

	public String getStatus() {
		return status;
	}

	public String getKycStatus() {
		return kycStatus;
	}

	public String getCurrency() {
		return currency;
	}

	public void setUser(User v) {
		user = v;
	}

	public void setAccountNumber(String v) {
		accountNumber = v;
	}

	public void setAccountType(String v) {
		accountType = v;
	}

	public void setBalance(BigDecimal v) {
		balance = v;
	}

	public void setPerTxnLimit(BigDecimal v) {
		perTxnLimit = v;
	}

	public void setDailyTransferLimit(BigDecimal v) {
		dailyTransferLimit = v;
	}

	public void setStatus(String v) {
		status = v;
	}

	public void setKycStatus(String v) {
		kycStatus = v;
	}

	public void setCurrency(String v) {
		currency = v;
	}

	public String getAccountType() {
		return accountType;
	}
	
	public OffsetDateTime getCreatedAt() {
	    return createdAt;
	}

	public OffsetDateTime getUpdatedAt() {
	    return updatedAt;
	}

	public boolean isCardFrozen() { return cardFrozen; }
	public void setCardFrozen(boolean v) { cardFrozen = v; }
	public boolean isOnlineTxnEnabled() { return onlineTxnEnabled; }
	public void setOnlineTxnEnabled(boolean v) { onlineTxnEnabled = v; }
	public boolean isAtmEnabled() { return atmEnabled; }
	public void setAtmEnabled(boolean v) { atmEnabled = v; }
	public boolean isPosEnabled() { return posEnabled; }
	public void setPosEnabled(boolean v) { posEnabled = v; }
	public boolean isIntlEnabled() { return intlEnabled; }
	public void setIntlEnabled(boolean v) { intlEnabled = v; }
	
}
