package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.OrgSummaryResponse;
import com.disha.taskmanager.dto.OrganisationResponse;
import com.disha.taskmanager.dto.UpdateUserOrgRequest;
import com.disha.taskmanager.dto.UserResponse;
import com.disha.taskmanager.entity.Department;
import com.disha.taskmanager.entity.Organisation;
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

    public OrganizationService(UserRepository userRepository, DepartmentRepository departmentRepository) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
    }

    // ── Caller resolution ─────────────────────────────────────────────────────

    private UserEntity requireUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
    }

    private Organisation requireOrg(UserEntity user) {
        if (user.getOrganisation() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Your account is not linked to any organisation.");
        }
        return user.getOrganisation();
    }

    // ── Team / Directory ──────────────────────────────────────────────────────

    /**
     * All active users in the caller's org except the caller — for task/info assignment.
     */
    @Transactional(readOnly = true)
    public List<UserResponse> getMyTeam(String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);

        return userRepository
                .findByOrganisationIdAndActiveIsTrueOrderByUsernameAsc(org.getId())
                .stream()
                .filter(u -> !u.getId().equals(caller.getId()))
                .map(UserResponse::from)
                .toList();
    }

    /**
     * Full org directory — all users in the caller's org (inc. inactive if requested).
     * Used by Organization management page.
     */
    @Transactional(readOnly = true)
    public List<UserResponse> getDirectory(Long departmentId, String roleFilter,
                                           String search, boolean includeInactive,
                                           String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);

        List<UserEntity> users = departmentId != null
                ? userRepository.findByOrganisationIdAndDepartmentIdOrderByUsernameAsc(org.getId(), departmentId)
                : userRepository.findByOrganisationIdOrderByUsernameAsc(org.getId());

        String normalizedSearch = search != null ? search.trim().toLowerCase() : "";
        String normalizedRole = roleFilter != null ? roleFilter.trim().toUpperCase() : "";

        return users.stream()
                .filter(u -> includeInactive || u.isActiveAccount())
                .filter(u -> {
                    if (normalizedRole.isEmpty() || "ALL".equals(normalizedRole)) return true;
                    Role ur = u.getRole() != null ? u.getRole() : Role.EMPLOYEE;
                    if ("EMPLOYEE".equals(normalizedRole)) return ur == Role.EMPLOYEE || ur == Role.USER;
                    return ur.name().equals(normalizedRole);
                })
                .filter(u -> {
                    if (normalizedSearch.isEmpty()) return true;
                    return (u.getUsername() != null && u.getUsername().toLowerCase().contains(normalizedSearch))
                            || (u.getEmail() != null && u.getEmail().toLowerCase().contains(normalizedSearch))
                            || (u.getDesignation() != null && u.getDesignation().toLowerCase().contains(normalizedSearch))
                            || (u.getDepartment() != null && u.getDepartment().getName() != null
                            && u.getDepartment().getName().toLowerCase().contains(normalizedSearch));
                })
                .map(UserResponse::from)
                .toList();
    }

    // ── Org summary ───────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public OrgSummaryResponse getSummary(String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);

        List<UserEntity> all = userRepository.findByOrganisationIdOrderByUsernameAsc(org.getId());
        long total = all.size();
        long active = all.stream().filter(UserEntity::isActiveAccount).count();
        long depts = departmentRepository.findByOrganisationIdOrderByNameAsc(org.getId()).size();
        long supervisors = all.stream().filter(u -> u.getRole() == Role.SUPERVISOR).count();
        long mds = all.stream().filter(u -> u.getRole() == Role.MD || u.getRole() == Role.ADMIN).count();

        return new OrgSummaryResponse(total, active, depts, supervisors, mds, mds > 0);
    }

    /** Returns the caller's organisation details (name + joinCode to share with employees). */
    @Transactional(readOnly = true)
    public OrganisationResponse getMyOrg(String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);
        return OrganisationResponse.from(org);
    }

    // ── Juniors ───────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<UserResponse> getJuniorsForUser(String userEmail) {
        UserEntity manager = requireUser(userEmail);

        Set<Long> visited = new HashSet<>();
        visited.add(manager.getId());
        Queue<Long> queue = new ArrayDeque<>();
        queue.add(manager.getId());

        List<UserResponse> juniors = new ArrayList<>();
        while (!queue.isEmpty()) {
            Long currentMgrId = queue.poll();
            for (UserEntity report : userRepository.findByManagerIdOrderByUsernameAsc(currentMgrId)) {
                if (visited.add(report.getId())) {
                    juniors.add(UserResponse.from(report));
                    queue.add(report.getId());
                }
            }
        }
        juniors.sort(Comparator.comparing(UserResponse::username, String.CASE_INSENSITIVE_ORDER));
        return juniors;
    }

    // ── Employee org management (MD only) ─────────────────────────────────────

    @Transactional
    public UserResponse updateEmployeeOrg(Long employeeId, UpdateUserOrgRequest request,
                                          String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);

        UserEntity employee = userRepository.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found."));

        // Must be in the same org
        if (employee.getOrganisation() == null ||
                !employee.getOrganisation().getId().equals(org.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only manage employees in your own organisation.");
        }

        if (request.role() != null) employee.setRole(request.role());

        if (request.departmentId() != null) {
            if (request.departmentId() <= 0) {
                employee.setDepartment(null);
            } else {
                Department dept = departmentRepository.findById(request.departmentId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found."));
                if (dept.getOrganisation() == null || !dept.getOrganisation().getId().equals(org.getId())) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Department does not belong to your organisation.");
                }
                employee.setDepartment(dept);
            }
        }

        if (request.managerId() != null) {
            if (request.managerId() <= 0) {
                employee.setManager(null);
            } else {
                if (request.managerId().equals(employee.getId()))
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "An employee cannot be their own manager.");
                UserEntity mgr = userRepository.findById(request.managerId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Manager not found."));
                if (wouldCreateCycle(employee.getId(), mgr))
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Cannot assign this manager — it would create a circular hierarchy.");
                employee.setManager(mgr);
            }
        }

        if (request.designation() != null) {
            String t = request.designation().trim();
            employee.setDesignation(t.isEmpty() ? null : t);
        }

        if (request.active() != null) employee.setActive(request.active());

        return UserResponse.from(userRepository.save(employee));
    }

    @Transactional
    public UserResponse claimInitialMdRole(String userEmail) {
        UserEntity user = requireUser(userEmail);
        Organisation org = requireOrg(user);

        long execCount = userRepository.countByOrganisationIdAndRoleIn(
                org.getId(), List.of(Role.MD, Role.ADMIN));
        if (execCount > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An MD or Admin already exists in your organisation.");
        }
        user.setRole(Role.MD);
        return UserResponse.from(userRepository.save(user));
    }

    private boolean wouldCreateCycle(Long employeeId, UserEntity candidate) {
        Set<Long> visited = new HashSet<>();
        UserEntity cursor = candidate;
        while (cursor != null) {
            if (employeeId.equals(cursor.getId())) return true;
            if (!visited.add(cursor.getId())) return true;
            cursor = cursor.getManager();
        }
        return false;
    }
}
