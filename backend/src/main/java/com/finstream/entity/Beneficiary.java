package com.finstream.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "beneficiaries")
public class Beneficiary {
    @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "owner_user_id", nullable = false) private User owner;
    @Column(name = "beneficiary_name", nullable = false) private String beneficiaryName;
    @Column(name = "account_number", nullable = false) private String accountNumber;
    @Column(name = "bank_name") private String bankName;
    @Column(name = "ifsc_code") private String ifscCode;
    private String nickname;
    @Column(name = "is_favorite") private boolean favorite;
    @Column(name = "created_at") private OffsetDateTime createdAt;
    @PrePersist void onCreate() { createdAt = OffsetDateTime.now(); }
    public UUID getId() { return id; }
    public String getBeneficiaryName() { return beneficiaryName; }
    public String getAccountNumber() { return accountNumber; }
    public String getBankName() { return bankName; }
    public String getIfscCode() { return ifscCode; }
    public String getNickname() { return nickname; }
    public boolean isFavorite() { return favorite; }
    public void setOwner(User v) { owner = v; }
    public void setBeneficiaryName(String v) { beneficiaryName = v; }
    public void setAccountNumber(String v) { accountNumber = v; }
    public void setBankName(String v) { bankName = v; }
    public void setIfscCode(String v) { ifscCode = v; }
    public void setNickname(String v) { nickname = v; }
    public void setFavorite(boolean v) { favorite = v; }
}
