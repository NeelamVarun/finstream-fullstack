package com.finstream.repository;
import com.finstream.entity.Beneficiary;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface BeneficiaryRepository extends JpaRepository<Beneficiary, UUID> {
    List<Beneficiary> findByOwner_IdOrderByBeneficiaryName(UUID ownerId);
    boolean existsByOwner_IdAndAccountNumber(UUID ownerId, String accountNumber);
    Optional<Beneficiary> findByIdAndOwner_Id(UUID id, UUID ownerId);
}
