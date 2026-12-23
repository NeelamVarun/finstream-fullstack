
package com.finstream.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "autopay_instructions")
public class AutoPayInstruction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "source_account_id")
    private Account sourceAccount;

    @Column(name = "destination_account_number", nullable = false)
    private String destinationAccountNumber;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private String frequency;

    @Column(name = "next_run_date", nullable = false)
    private LocalDate nextRunDate;

    @Column(nullable = false)
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "last_executed_at")
    private OffsetDateTime lastExecutedAt;

    @Column(name = "last_failure_reason")
    private String lastFailureReason;

    @Version
    private Long version;

    @PrePersist
    void created() {
        createdAt = OffsetDateTime.now();
    }

    public UUID getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public Account getSourceAccount() {
        return sourceAccount;
    }

    public String getDestinationAccountNumber() {
        return destinationAccountNumber;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getFrequency() {
        return frequency;
    }

    public LocalDate getNextRunDate() {
        return nextRunDate;
    }

    public String getStatus() {
        return status;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getLastExecutedAt() {
        return lastExecutedAt;
    }

    public String getLastFailureReason() {
        return lastFailureReason;
    }

    public Long getVersion() {
        return version;
    }

    public void setUser(User v) {
        user = v;
    }

    public void setSourceAccount(Account v) {
        sourceAccount = v;
    }

    public void setDestinationAccountNumber(String v) {
        destinationAccountNumber = v;
    }

    public void setAmount(BigDecimal v) {
        amount = v;
    }

    public void setFrequency(String v) {
        frequency = v;
    }

    public void setNextRunDate(LocalDate v) {
        nextRunDate = v;
    }

    public void setStatus(String v) {
        status = v;
    }

    public void setLastExecutedAt(OffsetDateTime v) {
        lastExecutedAt = v;
    }

    public void setLastFailureReason(String v) {
        lastFailureReason = v;
    }
}
