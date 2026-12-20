package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Long> {

    Optional<UserEntity> findByEmail(String email);

    Optional<UserEntity> findByEmailIgnoreCase(String email);

    // ── Org-scoped queries (used everywhere after multi-tenancy) ─────────────

    /** All active users in an org, sorted by username — used by /org/my-team */
    List<UserEntity> findByOrganisationIdAndActiveIsTrueOrderByUsernameAsc(Long organisationId);

    /** All users in an org regardless of active flag — used by MD employee list */
    List<UserEntity> findByOrganisationIdOrderByUsernameAsc(Long organisationId);

    /** Users in a specific dept within an org */
    List<UserEntity> findByOrganisationIdAndDepartmentIdOrderByUsernameAsc(Long organisationId, Long departmentId);

    /** Direct reports of a manager */
