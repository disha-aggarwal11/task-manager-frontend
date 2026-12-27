package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.Organisation;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface OrganisationRepository extends JpaRepository<Organisation, Long> {

    Optional<Organisation> findByJoinCodeIgnoreCase(String joinCode);

    boolean existsByJoinCodeIgnoreCase(String joinCode);

    /** Acquires a row-level write lock to prevent concurrent bootstrap-md race conditions. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Organisation o WHERE o.id = :id")
    Optional<Organisation> findByIdForUpdate(@Param("id") Long id);
}
