package com.boleteria.repository;

import com.boleteria.model.PaymentAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentAttemptRepository extends JpaRepository<PaymentAttempt, Long> {

    List<PaymentAttempt> findByOrderIdOrderByCreatedAtDesc(Long orderId);

    Optional<PaymentAttempt> findByProviderReference(String providerReference);

    @Query("SELECT pa FROM PaymentAttempt pa WHERE pa.status = 'PROCESSING' AND pa.createdAt < :cutoffTime")
    List<PaymentAttempt> findStuckProcessingAttempts(@Param("cutoffTime") java.time.Instant cutoffTime);
}