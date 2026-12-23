package com.finstream.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(nullable = false, unique = true) private String email;
    @Column(name = "full_name", nullable = false) private String fullName;
    @Column(name = "password_hash", nullable = false) private String passwordHash;
    @Column(name = "mpin_hash", nullable = false) private String mpinHash;
    @Column(name = "monthly_budget", nullable = false) private BigDecimal monthlyBudget = new BigDecimal("50000.00");
    @Column(nullable = false) private String role = "CUSTOMER";
    @Column(name = "created_at", nullable = false) private OffsetDateTime createdAt;
    @Column(name = "updated_at", nullable = false) private OffsetDateTime updatedAt;

    @PrePersist void onCreate() { createdAt = OffsetDateTime.now(); updatedAt = createdAt; }
    @PreUpdate void onUpdate() { updatedAt = OffsetDateTime.now(); }

    public UUID getId() { return id; }
    public String getEmail() { return email; }
    public String getFullName() { return fullName; }
    public String getPasswordHash() { return passwordHash; }
    public String getMpinHash() { return mpinHash; }
    public BigDecimal getMonthlyBudget() { return monthlyBudget; }
    public String getRole() { return role; }
    public void setEmail(String v) { email = v; }
    public void setFullName(String v) { fullName = v; }
    public void setPasswordHash(String v) { passwordHash = v; }
    public void setMpinHash(String v) { mpinHash = v; }
    public void setMonthlyBudget(BigDecimal v) { monthlyBudget = v; }
    public void setRole(String v) { role = v; }
}
