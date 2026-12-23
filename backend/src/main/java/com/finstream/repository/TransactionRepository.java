package com.finstream.repository;
import com.finstream.entity.BankTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface TransactionRepository extends JpaRepository<BankTransaction, UUID> {
    Optional<BankTransaction> findByIdempotencyKey(String key);
    List<BankTransaction> findTop50ByFromAccount_AccountNumberOrToAccount_AccountNumberOrderByCreatedAtDesc(String from, String to);
}
