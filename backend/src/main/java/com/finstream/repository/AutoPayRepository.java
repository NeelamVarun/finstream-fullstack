
package com.finstream.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.finstream.entity.AutoPayInstruction;

import jakarta.persistence.LockModeType;

public interface AutoPayRepository extends JpaRepository<AutoPayInstruction, UUID> {

    List<AutoPayInstruction> findByUser_EmailIgnoreCaseOrderByCreatedAtDesc(String email);

    Optional<AutoPayInstruction> findByIdAndUser_EmailIgnoreCase(UUID id, String email);

    List<AutoPayInstruction> findByStatusAndNextRunDateLessThanEqual(
            String status, LocalDate date);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM AutoPayInstruction a WHERE a.id = :id")
    Optional<AutoPayInstruction> findByIdForUpdate(@Param("id") UUID id);
}
