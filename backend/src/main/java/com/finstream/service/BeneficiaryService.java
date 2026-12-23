package com.finstream.service;

import com.finstream.dto.*;
import com.finstream.entity.Beneficiary;
import com.finstream.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
public class BeneficiaryService {
    private final UserRepository users;
    private final BeneficiaryRepository beneficiaries;
    public BeneficiaryService(UserRepository users, BeneficiaryRepository beneficiaries) {
        this.users = users; this.beneficiaries = beneficiaries;
    }
    public List<BeneficiaryResponse> list(String email) {
        var user = users.findByEmailIgnoreCase(email).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return beneficiaries.findByOwner_IdOrderByBeneficiaryName(user.getId()).stream().map(this::map).toList();
    }
    @Transactional
    public BeneficiaryResponse add(String email, BeneficiaryRequest request) {
        var user = users.findByEmailIgnoreCase(email).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (beneficiaries.existsByOwner_IdAndAccountNumber(user.getId(), request.accountNumber()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Beneficiary already exists");
        Beneficiary b = new Beneficiary();
        b.setOwner(user); b.setBeneficiaryName(request.beneficiaryName());
        b.setAccountNumber(request.accountNumber()); b.setBankName(request.bankName());
        b.setIfscCode(request.ifscCode()); b.setNickname(request.nickname());
        return map(beneficiaries.save(b));
    }
    private BeneficiaryResponse map(Beneficiary b) {
        return new BeneficiaryResponse(b.getId(), b.getBeneficiaryName(), b.getAccountNumber(),
                b.getBankName(), b.getIfscCode(), b.getNickname(), b.isFavorite());
    }
}
