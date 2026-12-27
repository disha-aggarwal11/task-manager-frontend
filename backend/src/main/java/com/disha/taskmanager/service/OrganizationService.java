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
import com.disha.taskmanager.repository.OrganisationRepository;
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
    private final OrganisationRepository organisationRepository;
    private final RefreshTokenService refreshTokenService;

    public OrganizationService(UserRepository userRepository,
                               DepartmentRepository departmentRepository,
                               OrganisationRepository organisationRepository,
                               RefreshTokenService refreshTokenService) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.organisationRepository = organisationRepository;
        this.refreshTokenService = refreshTokenService;
    }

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

    /** Returns organisation details; joinCode is exposed only to MD/Admin users. */
    @Transactional(readOnly = true)
    public OrganisationResponse getMyOrg(String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);
        boolean isExec = caller.getRole() != null && caller.getRole().isExecutive();
        return new OrganisationResponse(
                org.getId(),
                org.getName(),
                isExec ? org.getJoinCode() : null,
                org.getCreatedAt()
        );
    }

    /** Batched org-scoped BFS traversal to avoid N+1 queries and cross-tenant leakage. */
    @Transactional(readOnly = true)
    public List<UserResponse> getJuniorsForUser(String userEmail) {
        UserEntity manager = requireUser(userEmail);
        Long orgId = manager.getOrganisation() != null ? manager.getOrganisation().getId() : null;

        Set<Long> visited = new HashSet<>();
        visited.add(manager.getId());
        List<Long> frontier = List.of(manager.getId());

        List<UserResponse> juniors = new ArrayList<>();
        while (!frontier.isEmpty()) {
            List<UserEntity> reports = orgId != null
                    ? userRepository.findByOrganisationIdAndManagerIdInOrderByUsernameAsc(orgId, frontier)
                    : userRepository.findByManagerIdOrderByUsernameAsc(frontier.get(0));

            List<Long> nextFrontier = new ArrayList<>();
            for (UserEntity report : reports) {
                if (visited.add(report.getId())) {
                    juniors.add(UserResponse.from(report));
                    nextFrontier.add(report.getId());
                }
            }
            frontier = orgId != null ? nextFrontier : List.of();
        }
        juniors.sort(Comparator.comparing(UserResponse::username, String.CASE_INSENSITIVE_ORDER));
        return juniors;
    }

    @Transactional
    public UserResponse updateEmployeeOrg(Long employeeId, UpdateUserOrgRequest request,
                                          String callerEmail) {
        UserEntity caller = requireUser(callerEmail);
        Organisation org = requireOrg(caller);
        boolean callerIsAdmin = caller.getRole() == Role.ADMIN;

        UserEntity employee = userRepository.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found."));

        if (employee.getOrganisation() == null ||
                !employee.getOrganisation().getId().equals(org.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only manage employees in your own organisation.");
        }

        // Prevent non-ADMIN (MD) from modifying ADMIN accounts or granting ADMIN privilege
        if (!callerIsAdmin && employee.getRole() == Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only an Admin can modify an Admin account.");
        }
        if (request.role() != null && request.role() == Role.ADMIN && !callerIsAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only an Admin can assign the Admin role.");
        }

        boolean wasExec = employee.getRole() != null && employee.getRole().isExecutive();
        boolean wasActive = employee.isActiveAccount();

        if (request.active() != null && !request.active() && employee.getId().equals(caller.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "You cannot deactivate your own account.");
        }

        boolean willBeExec = request.role() != null ? request.role().isExecutive() : wasExec;
        boolean willBeActive = request.active() != null ? request.active() : wasActive;

        // Prevent removing/deactivating the last active MD/Admin in the organisation
        if (wasExec && wasActive && (!willBeExec || !willBeActive)) {
            long activeExecs = userRepository.countByOrganisationIdAndActiveIsTrueAndRoleIn(
                    org.getId(), List.of(Role.MD, Role.ADMIN));
            if (activeExecs <= 1) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Cannot demote or deactivate the last active MD/Admin in your organisation.");
            }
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
                // Prevent cross-tenant manager assignment
                if (mgr.getOrganisation() == null || !mgr.getOrganisation().getId().equals(org.getId())) {
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                            "Manager must belong to your own organisation.");
                }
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

        if (request.active() != null) {
            employee.setActive(request.active());
            if (!request.active()) {
                refreshTokenService.deleteByUser(employee);
            }
        }

        return UserResponse.from(userRepository.save(employee));
    }

    @Transactional
    public UserResponse claimInitialMdRole(String userEmail) {
        UserEntity user = requireUser(userEmail);
        Organisation org = requireOrg(user);

        // Lock organisation row to prevent concurrent users from both claiming MD
        organisationRepository.findByIdForUpdate(org.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Organisation not found."));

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
