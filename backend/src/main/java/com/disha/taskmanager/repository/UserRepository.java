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

    // ── Org-scoped queries ───────────────────────────────────────────────────

    /** All active users in an org — for /org/my-team */
    List<UserEntity> findByOrganisationIdAndActiveIsTrueOrderByUsernameAsc(Long organisationId);

    /** All users in an org (inc. inactive) — for MD employee list */
    List<UserEntity> findByOrganisationIdOrderByUsernameAsc(Long organisationId);

    /** Users in a dept within an org — for department filtering */
    List<UserEntity> findByOrganisationIdAndDepartmentIdOrderByUsernameAsc(Long organisationId, Long departmentId);

    /** Direct reports of a manager */
    List<UserEntity> findByManagerIdOrderByUsernameAsc(Long managerId);

    /** Count by department */
    long countByDepartmentId(Long departmentId);

    /** Count MD/Admin in a specific org — enforces one-MD-per-org */
    long countByOrganisationIdAndRoleIn(Long organisationId, Collection<Role> roles);

    /** Count MD/Admin system-wide */
    long countByRoleIn(Collection<Role> roles);
}
