package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.DepartmentRequest;
import com.disha.taskmanager.dto.DepartmentResponse;
import com.disha.taskmanager.entity.Department;
import com.disha.taskmanager.entity.Organisation;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.DepartmentRepository;
import com.disha.taskmanager.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;

    public DepartmentService(DepartmentRepository departmentRepository, UserRepository userRepository) {
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
    }

    private UserEntity requireUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
    }

    private Organisation requireOrg(UserEntity user) {
        if (user.getOrganisation() == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Your account is not linked to any organisation.");
        return user.getOrganisation();
    }

    // ── Org-scoped reads ──────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAllDepartments(String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);
        return departmentRepository.findByOrganisationIdOrderByNameAsc(org.getId())
                .stream()
                .map(d -> toResponse(d, org.getId()))
                .toList();
    }

    /** Public endpoint used at signup — no auth, returns depts for given orgCode. */
    @Transactional(readOnly = true)
    public List<DepartmentResponse> getPublicDepartments(String orgCode) {
        if (orgCode == null || orgCode.isBlank()) return List.of();
        // Resolve org from code, then return its depts
        return departmentRepository.findAllByOrderByNameAsc().stream()
                .filter(d -> d.getOrganisation() != null
                        && d.getOrganisation().getJoinCode().equalsIgnoreCase(orgCode.trim()))
                .map(d -> toResponse(d, d.getOrganisation().getId()))
                .toList();
    }

    // ── Org-scoped writes ─────────────────────────────────────────────────────

    @Transactional
    public DepartmentResponse createDepartment(DepartmentRequest request, String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);

        String name = request.name().trim();
        String code = normalizeCode(request.code());

        if (departmentRepository.existsByOrganisationIdAndNameIgnoreCase(org.getId(), name))
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A department with this name already exists in your organisation.");
        if (code != null && departmentRepository.existsByOrganisationIdAndCodeIgnoreCase(org.getId(), code))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Department code is already in use.");

        Department dept = new Department(name, code, request.description() != null
                ? request.description().trim() : null);
        dept.setOrganisation(org);
        return toResponse(departmentRepository.save(dept), org.getId());
    }

    @Transactional
    public DepartmentResponse updateDepartment(Long id, DepartmentRequest request, String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);

        Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found."));

        if (dept.getOrganisation() == null || !dept.getOrganisation().getId().equals(org.getId()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only edit departments in your own organisation.");

        String name = request.name().trim();
        String code = normalizeCode(request.code());

        if (!dept.getName().equalsIgnoreCase(name)
                && departmentRepository.existsByOrganisationIdAndNameIgnoreCase(org.getId(), name))
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A department with this name already exists.");

        if (code != null
                && (dept.getCode() == null || !dept.getCode().equalsIgnoreCase(code))
                && departmentRepository.existsByOrganisationIdAndCodeIgnoreCase(org.getId(), code))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Department code is already in use.");

        dept.setName(name);
        dept.setCode(code);
        dept.setDescription(request.description() != null ? request.description().trim() : null);
        return toResponse(departmentRepository.save(dept), org.getId());
    }

    @Transactional
    public void deleteDepartment(Long id, String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);

        Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found."));

        if (dept.getOrganisation() == null || !dept.getOrganisation().getId().equals(org.getId()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only delete departments in your own organisation.");

        long members = userRepository.countByDepartmentId(id);
        if (members > 0)
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot delete department while " + members + " employee(s) are assigned to it.");

        departmentRepository.delete(dept);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private String normalizeCode(String code) {
        return (code == null || code.isBlank()) ? null : code.trim().toUpperCase();
    }

    private DepartmentResponse toResponse(Department dept, Long orgId) {
        long memberCount = userRepository.countByDepartmentId(dept.getId());
        return new DepartmentResponse(dept.getId(), dept.getName(), dept.getCode(),
                dept.getDescription(), memberCount, dept.getCreatedAt());
    }
}
