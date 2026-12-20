package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DepartmentRepository extends JpaRepository<Department, Long> {

    // ── Org-scoped ───────────────────────────────────────────────────────────

    List<Department> findByOrganisationIdOrderByNameAsc(Long organisationId);

    Optional<Department> findByOrganisationIdAndNameIgnoreCase(Long organisationId, String name);

    boolean existsByOrganisationIdAndNameIgnoreCase(Long organisationId, String name);

    boolean existsByOrganisationIdAndCodeIgnoreCase(Long organisationId, String code);

    // ── Legacy (kept so existing callers compile; routes to same DB table) ───

    Optional<Department> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByCodeIgnoreCase(String code);

    List<Department> findAllByOrderByNameAsc();
}
