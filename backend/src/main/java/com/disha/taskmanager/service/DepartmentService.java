package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.DepartmentRequest;
import com.disha.taskmanager.dto.DepartmentResponse;
import com.disha.taskmanager.entity.Department;
import com.disha.taskmanager.entity.Organisation;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.DepartmentRepository;
import com.disha.taskmanager.repository.OrganisationRepository;
import com.disha.taskmanager.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final OrganisationRepository organisationRepository;

    public DepartmentService(DepartmentRepository departmentRepository,
                             UserRepository userRepository,
                             OrganisationRepository organisationRepository) {
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.organisationRepository = organisationRepository;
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

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAllDepartments(String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);

        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : userRepository.countUsersByDepartmentInOrg(org.getId())) {
            counts.put((Long) row[0], (Long) row[1]);
        }

        return departmentRepository.findByOrganisationIdOrderByNameAsc(org.getId())
                .stream()
                .map(d -> new DepartmentResponse(
                        d.getId(), d.getName(), d.getCode(),
                        d.getDescription(), counts.getOrDefault(d.getId(), 0L), d.getCreatedAt()))
                .toList();
    }

    /** Public endpoint used at signup — indexed lookup by orgCode, omits internal member counts. */
    @Transactional(readOnly = true)
    public List<DepartmentResponse> getPublicDepartments(String orgCode) {
        if (orgCode == null || orgCode.isBlank()) return List.of();
        return organisationRepository.findByJoinCodeIgnoreCase(orgCode.trim())
                .map(org -> departmentRepository.findByOrganisationIdOrderByNameAsc(org.getId())
                        .stream()
                        .map(d -> new DepartmentResponse(d.getId(), d.getName(), d.getCode(),
                                d.getDescription(), 0L, null))
                        .toList())
                .orElse(List.of());
    }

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
        Department saved = departmentRepository.save(dept);
        return new DepartmentResponse(saved.getId(), saved.getName(), saved.getCode(),
                saved.getDescription(), 0L, saved.getCreatedAt());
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
        Department saved = departmentRepository.save(dept);
        long members = userRepository.countByDepartmentId(saved.getId());
        return new DepartmentResponse(saved.getId(), saved.getName(), saved.getCode(),
                saved.getDescription(), members, saved.getCreatedAt());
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

    private String normalizeCode(String code) {
        return (code == null || code.isBlank()) ? null : code.trim().toUpperCase();
    }
}
