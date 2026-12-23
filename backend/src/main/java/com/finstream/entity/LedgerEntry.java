package com.finstream.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "ledger_entries")
public class LedgerEntry {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "transaction_id", nullable = false) private BankTransaction transaction;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "account_id", nullable = false) private Account account;
    @Column(name = "entry_type", nullable = false) private String entryType;
    @Column(nullable = false) private BigDecimal amount;
    @Column(name = "balance_after", nullable = false) private BigDecimal balanceAfter;
    @Column(name = "created_at") private OffsetDateTime createdAt;
    @PrePersist void onCreate() { createdAt = OffsetDateTime.now(); }
    public void setTransaction(BankTransaction v) { transaction = v; }
    public void setAccount(Account v) { account = v; }
    public void setEntryType(String v) { entryType = v; }
    public void setAmount(BigDecimal v) { amount = v; }
    public void setBalanceAfter(BigDecimal v) { balanceAfter = v; }
}
