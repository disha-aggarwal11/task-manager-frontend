package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.UserEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Long> {

    @EntityGraph(attributePaths = {"department", "manager", "organisation"})
    Optional<UserEntity> findByEmail(String email);

    @EntityGraph(attributePaths = {"department", "manager", "organisation"})
    Optional<UserEntity> findByEmailIgnoreCase(String email);

    @EntityGraph(attributePaths = {"department", "manager", "organisation"})
    List<UserEntity> findByOrganisationIdAndActiveIsTrueOrderByUsernameAsc(Long organisationId);

    @EntityGraph(attributePaths = {"department", "manager", "organisation"})
    List<UserEntity> findByOrganisationIdOrderByUsernameAsc(Long organisationId);

    @EntityGraph(attributePaths = {"department", "manager", "organisation"})
    List<UserEntity> findByOrganisationIdAndDepartmentIdOrderByUsernameAsc(Long organisationId, Long departmentId);

    @EntityGraph(attributePaths = {"department", "manager", "organisation"})
    List<UserEntity> findByManagerIdOrderByUsernameAsc(Long managerId);

    /** Batched hierarchy traversal — eliminates N+1 queries when walking manager trees. */
    @EntityGraph(attributePaths = {"department", "manager", "organisation"})
    List<UserEntity> findByOrganisationIdAndManagerIdInOrderByUsernameAsc(Long organisationId, Collection<Long> managerIds);

    @EntityGraph(attributePaths = {"department", "manager", "organisation"})
    Page<UserEntity> findAll(Pageable pageable);

    long countByDepartmentId(Long departmentId);

    /** Single aggregate query replacing N per-department COUNT queries. */
    @Query("SELECT u.department.id, COUNT(u) FROM UserEntity u WHERE u.organisation.id = :orgId AND u.department IS NOT NULL GROUP BY u.department.id")
    List<Object[]> countUsersByDepartmentInOrg(@Param("orgId") Long orgId);

    long countByOrganisationIdAndRoleIn(Long organisationId, Collection<Role> roles);

    long countByOrganisationIdAndActiveIsTrueAndRoleIn(Long organisationId, Collection<Role> roles);

    long countByRoleIn(Collection<Role> roles);
}
