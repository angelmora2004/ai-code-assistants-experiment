package com.boleteria.repository;

import com.boleteria.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    
    Optional<User> findByEmail(String email);
    
    boolean existsByEmail(String email);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.user.id = :userId AND o.event.id = :eventId AND o.status IN ('PENDING', 'PAID')")
    long countActiveOrdersByUserAndEvent(@Param("userId") Long userId, @Param("eventId") Long eventId);
}