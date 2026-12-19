package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.DepartmentRequest;
import com.disha.taskmanager.dto.DepartmentResponse;
import com.disha.taskmanager.entity.Department;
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

    public DepartmentService(
            DepartmentRepository departmentRepository,
            UserRepository userRepository
    ) {
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAllDepartments() {
        return departmentRepository.findAllByOrderByNameAsc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public DepartmentResponse createDepartment(DepartmentRequest request) {
        String name = request.name().trim();
        String code = normalizeCode(request.code());
        String description = request.description() != null ? request.description().trim() : null;

        if (departmentRepository.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Department with this name already exists.");
        }
        if (code != null && departmentRepository.existsByCodeIgnoreCase(code)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Department code is already in use.");
        }

        Department department = new Department(name, code, description);
        return toResponse(departmentRepository.save(department));
    }

    @Transactional
    public DepartmentResponse updateDepartment(Long id, DepartmentRequest request) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found."));

        String name = request.name().trim();
        String code = normalizeCode(request.code());
        String description = request.description() != null ? request.description().trim() : null;

        if (!department.getName().equalsIgnoreCase(name) && departmentRepository.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Department with this name already exists.");
        }
        if (code != null && (department.getCode() == null || !department.getCode().equalsIgnoreCase(code))
                && departmentRepository.existsByCodeIgnoreCase(code)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Department code is already in use.");
        }

        department.setName(name);
        department.setCode(code);
        department.setDescription(description);
        return toResponse(departmentRepository.save(department));
    }

    @Transactional
    public void deleteDepartment(Long id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found."));

        long members = userRepository.countByDepartmentId(id);
        if (members > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete department while " + members + " employee(s) are assigned to it. Reassign them first."
            );
        }

        departmentRepository.delete(department);
    }

    private String normalizeCode(String code) {
        if (code == null || code.isBlank()) {
            return null;
        }
        return code.trim().toUpperCase();
    }

    private DepartmentResponse toResponse(Department department) {
        long memberCount = userRepository.countByDepartmentId(department.getId());
        return new DepartmentResponse(
                department.getId(),
                department.getName(),
                department.getCode(),
                department.getDescription(),
                memberCount,
                department.getCreatedAt()
        );
    }
}
