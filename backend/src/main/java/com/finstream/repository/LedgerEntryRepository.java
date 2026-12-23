package com.finstream.repository;
import com.finstream.entity.LedgerEntry;
import org.springframework.data.jpa.repository.JpaRepository;
public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, Long> {}
