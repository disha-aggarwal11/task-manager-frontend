package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.OrgSummaryResponse;
import com.disha.taskmanager.dto.UpdateUserOrgRequest;
import com.disha.taskmanager.dto.UserResponse;
import com.disha.taskmanager.entity.Department;
import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.DepartmentRepository;
import com.disha.taskmanager.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Service
public class OrganizationService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;

    public OrganizationService(
            UserRepository userRepository,
            DepartmentRepository departmentRepository
    ) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
    }

    /**
     * Returns all active users except the caller — the assignable team for task/info assignment.
     * Everyone in the same system (single-tenant deployment) is in the same organisation.
     */
    @Transactional(readOnly = true)
    public List<UserResponse> getMyTeam(String callerEmail) {
        UserEntity caller = userRepository.findByEmailIgnoreCase(callerEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));

        return userRepository.findAllByOrderByUsernameAsc().stream()
                .filter(UserEntity::isActiveAccount)
                .filter(u -> !u.getId().equals(caller.getId()))   // exclude self
                .map(UserResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getDirectory(Long departmentId, String roleFilter, String search, boolean includeInactive) {
        List<UserEntity> users = departmentId != null
                ? userRepository.findByDepartmentIdOrderByUsernameAsc(departmentId)
                : userRepository.findAllByOrderByUsernameAsc();

        String normalizedSearch = search != null ? search.trim().toLowerCase() : "";
        String normalizedRole = roleFilter != null ? roleFilter.trim().toUpperCase() : "";

        return users.stream()
                .filter(user -> includeInactive || user.isActiveAccount())
                .filter(user -> {
                    if (normalizedRole.isEmpty() || "ALL".equals(normalizedRole)) return true;
                    Role userRole = user.getRole() != null ? user.getRole() : Role.EMPLOYEE;
                    if ("EMPLOYEE".equals(normalizedRole)) {
                        return userRole == Role.EMPLOYEE || userRole == Role.USER;
                    }
                    return userRole.name().equals(normalizedRole);
                })
                .filter(user -> {
                    if (normalizedSearch.isEmpty()) return true;
                    boolean matchesName = user.getUsername() != null
                            && user.getUsername().toLowerCase().contains(normalizedSearch);
                    boolean matchesEmail = user.getEmail() != null
                            && user.getEmail().toLowerCase().contains(normalizedSearch);
                    boolean matchesDesignation = user.getDesignation() != null
                            && user.getDesignation().toLowerCase().contains(normalizedSearch);
                    boolean matchesDept = user.getDepartment() != null
                            && user.getDepartment().getName() != null
                            && user.getDepartment().getName().toLowerCase().contains(normalizedSearch);
                    return matchesName || matchesEmail || matchesDesignation || matchesDept;
                })
                .map(UserResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrgSummaryResponse getSummary() {
        List<UserEntity> allUsers = userRepository.findAll();
        long totalEmployees = allUsers.size();
        long activeEmployees = allUsers.stream().filter(UserEntity::isActiveAccount).count();
        long totalDepartments = departmentRepository.count();
        long totalSupervisors = allUsers.stream()
                .filter(u -> u.getRole() == Role.SUPERVISOR)
                .count();
        long totalMds = allUsers.stream()
                .filter(u -> u.getRole() == Role.MD || u.getRole() == Role.ADMIN)
                .count();

        return new OrgSummaryResponse(
                totalEmployees,
                activeEmployees,
                totalDepartments,
                totalSupervisors,
                totalMds,
                totalMds > 0
        );
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getJuniorsForUser(String userEmail) {
        UserEntity manager = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));

        // Cycle-safe BFS across reporting hierarchy so seniors see direct and indirect juniors
        Set<Long> visitedIds = new HashSet<>();
        visitedIds.add(manager.getId());
        Queue<Long> queue = new ArrayDeque<>();
        queue.add(manager.getId());

        List<UserResponse> juniors = new ArrayList<>();
        while (!queue.isEmpty()) {
            Long currentManagerId = queue.poll();
            List<UserEntity> reports = userRepository.findByManagerIdOrderByUsernameAsc(currentManagerId);
            for (UserEntity report : reports) {
                if (visitedIds.add(report.getId())) {
                    juniors.add(UserResponse.from(report));
                    queue.add(report.getId());
                }
            }
        }

        juniors.sort(Comparator.comparing(UserResponse::username, String.CASE_INSENSITIVE_ORDER));
        return juniors;
    }

    @Transactional
    public UserResponse updateEmployeeOrg(Long employeeId, UpdateUserOrgRequest request) {
        UserEntity employee = userRepository.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found."));

        if (request.role() != null) {
            employee.setRole(request.role());
        }

        if (request.departmentId() != null) {
            if (request.departmentId() <= 0) {
                employee.setDepartment(null);
            } else {
                Department department = departmentRepository.findById(request.departmentId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found."));
                employee.setDepartment(department);
            }
        }

        if (request.managerId() != null) {
            if (request.managerId() <= 0) {
                employee.setManager(null);
            } else {
                if (request.managerId().equals(employee.getId())) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "An employee cannot be their own manager.");
                }
                UserEntity newManager = userRepository.findById(request.managerId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Selected manager not found."));
                if (wouldCreateCycle(employee.getId(), newManager)) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Cannot assign this manager because it would create a circular reporting hierarchy."
                    );
                }
                employee.setManager(newManager);
            }
        }

        if (request.designation() != null) {
            String trimmed = request.designation().trim();
            employee.setDesignation(trimmed.isEmpty() ? null : trimmed);
        }

        if (request.active() != null) {
            employee.setActive(request.active());
        }

        return UserResponse.from(userRepository.save(employee));
    }

    @Transactional
    public UserResponse claimInitialMdRole(String userEmail) {
        long executiveCount = userRepository.countByRoleIn(List.of(Role.MD, Role.ADMIN));
        if (executiveCount > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An MD or Admin account already exists. Ask them to update your role."
            );
        }

        UserEntity user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        user.setRole(Role.MD);
        return UserResponse.from(userRepository.save(user));
    }

    private boolean wouldCreateCycle(Long employeeId, UserEntity candidateManager) {
        Set<Long> visited = new HashSet<>();
        UserEntity cursor = candidateManager;
        while (cursor != null) {
            if (employeeId.equals(cursor.getId())) {
                return true;
            }
            if (!visited.add(cursor.getId())) {
                return true;
            }
            cursor = cursor.getManager();
        }
        return false;
    }
}
