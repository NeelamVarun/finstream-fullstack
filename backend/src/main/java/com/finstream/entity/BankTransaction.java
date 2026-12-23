package com.finstream.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "transactions")
public class BankTransaction {
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "from_account_id")
	private Account fromAccount;
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "to_account_id")
	private Account toAccount;
	@Column(nullable = false)
	private BigDecimal amount;
	@Column(nullable = false)
	private String category;
	private String description;
	@Column(nullable = false)
	private String status;
	@Column(name = "idempotency_key", nullable = false, unique = true)
	private String idempotencyKey;
	@Column(name = "failure_reason")
	private String failureReason;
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

	public Account getFromAccount() {
		return fromAccount;
	}

	public Account getToAccount() {
		return toAccount;
	}

	public BigDecimal getAmount() {
		return amount;
	}

	public String getCategory() {
		return category;
	}

	public String getDescription() {
		return description;
	}

	public String getStatus() {
		return status;
	}

	public OffsetDateTime getCreatedAt() {
		return createdAt;
	}

	public void setFromAccount(Account v) {
		fromAccount = v;
	}

	public void setToAccount(Account v) {
		toAccount = v;
	}

	public void setAmount(BigDecimal v) {
		amount = v;
	}

	public void setCategory(String v) {
		category = v;
	}

	public void setDescription(String v) {
		description = v;
	}

	public void setStatus(String v) {
		status = v;
	}

	public void setIdempotencyKey(String v) {
		idempotencyKey = v;
	}
}
