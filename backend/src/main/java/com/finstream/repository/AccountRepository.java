
package com.finstream.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.finstream.entity.Account;

import jakarta.persistence.LockModeType;

public interface AccountRepository extends JpaRepository<Account, UUID> {

    Optional<Account> findByAccountNumber(String accountNumber);

    @Query("""
            select a
            from Account a
            join fetch a.user
            where a.user.id = :userId
            """)
    List<Account> findByUser_Id(@Param("userId") UUID userId);

    // Fetch account and user together for transaction notifications.
    @Query("""
            select a
            from Account a
            join fetch a.user
            where a.accountNumber = :accountNumber
            """)
    Optional<Account> findByAccountNumberWithUser(
            @Param("accountNumber") String accountNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Account a where a.accountNumber = :number")
    Optional<Account> findByAccountNumberForUpdate(@Param("number") String number);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Account a where a.user.id = :userId")
    Optional<Account> findByUserIdForUpdate(@Param("userId") UUID userId);
    
    @Query("""
            select a
            from Account a
            join fetch a.user
            where a.kycStatus = 'PENDING'
            order by a.createdAt asc
            """)
    List<Account> findPendingKycAccounts();

    @Query("""
            select a
            from Account a
            join fetch a.user u
            where u.role = 'CUSTOMER'
            order by a.createdAt desc
            """)
    List<Account> findAllCustomerAccounts();

    long countByKycStatus(String kycStatus);

    long countByStatus(String status);

    @Query("select count(a) from Account a where a.kycStatus in ('VERIFIED', 'APPROVED')")
    long countVerifiedKycAccounts();
}
