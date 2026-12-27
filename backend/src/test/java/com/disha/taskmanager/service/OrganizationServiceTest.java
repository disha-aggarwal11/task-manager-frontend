package com.disha.taskmanager.service;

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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrganizationServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private OrganisationRepository organisationRepository;

    @Mock
    private RefreshTokenService refreshTokenService;

    @InjectMocks
    private OrganizationService organizationService;

    private Organisation org(Long id, String name, String code) {
        Organisation o = new Organisation(name, code);
        o.setId(id);
        return o;
    }

    private UserEntity user(Long id, String name, String email, Role role, Organisation org) {
        UserEntity u = new UserEntity(id, name, email, "pw");
        u.setRole(role);
        u.setOrganisation(org);
        u.setActive(true);
        return u;
    }

    @Test
    void updateEmployeeOrgShouldRejectSelfAsManager() {
        Organisation acme = org(1L, "Acme", "ACME-1");
        UserEntity md = user(99L, "MD", "md@company.com", Role.MD, acme);
        UserEntity emp = user(1L, "Ravi", "ravi@company.com", Role.EMPLOYEE, acme);

        when(userRepository.findByEmailIgnoreCase("md@company.com")).thenReturn(Optional.of(md));
        when(userRepository.findById(1L)).thenReturn(Optional.of(emp));

        UpdateUserOrgRequest req = new UpdateUserOrgRequest(null, null, 1L, null, null);
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> organizationService.updateEmployeeOrg(1L, req, "md@company.com")
        );
        assertEquals(400, ex.getStatusCode().value());
    }

    @Test
    void updateEmployeeOrgShouldRejectCrossTenantManager() {
        Organisation orgA = org(1L, "OrgA", "ORGA-1");
        Organisation orgB = org(2L, "OrgB", "ORGB-2");
        UserEntity mdA = user(99L, "MD", "md@orga.com", Role.MD, orgA);
        UserEntity empA = user(1L, "Ravi", "ravi@orga.com", Role.EMPLOYEE, orgA);
        UserEntity mgrB = user(2L, "BossB", "boss@orgb.com", Role.SUPERVISOR, orgB);

        when(userRepository.findByEmailIgnoreCase("md@orga.com")).thenReturn(Optional.of(mdA));
        when(userRepository.findById(1L)).thenReturn(Optional.of(empA));
        when(userRepository.findById(2L)).thenReturn(Optional.of(mgrB));

        UpdateUserOrgRequest req = new UpdateUserOrgRequest(null, null, 2L, null, null);
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> organizationService.updateEmployeeOrg(1L, req, "md@orga.com")
        );
        assertEquals(403, ex.getStatusCode().value());
    }

    @Test
    void updateEmployeeOrgShouldPreventMdFromGrantingAdminRole() {
        Organisation acme = org(1L, "Acme", "ACME-1");
        UserEntity md = user(99L, "MD", "md@company.com", Role.MD, acme);
        UserEntity emp = user(1L, "Ravi", "ravi@company.com", Role.EMPLOYEE, acme);

        when(userRepository.findByEmailIgnoreCase("md@company.com")).thenReturn(Optional.of(md));
        when(userRepository.findById(1L)).thenReturn(Optional.of(emp));

        UpdateUserOrgRequest req = new UpdateUserOrgRequest(Role.ADMIN, null, null, null, null);
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> organizationService.updateEmployeeOrg(1L, req, "md@company.com")
        );
        assertEquals(403, ex.getStatusCode().value());
    }

    @Test
    void updateEmployeeOrgShouldRevokeRefreshTokensOnDeactivation() {
        Organisation acme = org(1L, "Acme", "ACME-1");
        UserEntity md = user(99L, "MD", "md@company.com", Role.MD, acme);
        UserEntity emp = user(1L, "Ravi", "ravi@company.com", Role.EMPLOYEE, acme);

        when(userRepository.findByEmailIgnoreCase("md@company.com")).thenReturn(Optional.of(md));
        when(userRepository.findById(1L)).thenReturn(Optional.of(emp));
        when(userRepository.save(any(UserEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        organizationService.updateEmployeeOrg(1L, new UpdateUserOrgRequest(null, null, null, null, false), "md@company.com");

        verify(refreshTokenService).deleteByUser(emp);
    }

    @Test
    void updateEmployeeOrgShouldRejectCircularManagerHierarchy() {
        Organisation acme = org(1L, "Acme", "ACME-1");
        UserEntity md = user(99L, "MD", "md@company.com", Role.MD, acme);
        UserEntity manager = user(1L, "Manager", "m@company.com", Role.SUPERVISOR, acme);
        UserEntity junior = user(2L, "Junior", "j@company.com", Role.EMPLOYEE, acme);
        junior.setManager(manager);

        when(userRepository.findByEmailIgnoreCase("md@company.com")).thenReturn(Optional.of(md));
        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(userRepository.findById(2L)).thenReturn(Optional.of(junior));

        UpdateUserOrgRequest req = new UpdateUserOrgRequest(null, null, 2L, null, null);
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> organizationService.updateEmployeeOrg(1L, req, "md@company.com")
        );
        assertEquals(400, ex.getStatusCode().value());
        assertTrue(ex.getReason().toLowerCase().contains("circular"));
    }

    @Test
    void updateEmployeeOrgShouldAssignDepartmentAndRole() {
        Organisation acme = org(1L, "Acme", "ACME-1");
        Department dept = new Department("Sales", "SALES", "Sales team");
        dept.setId(10L);
        dept.setOrganisation(acme);

        UserEntity md = user(99L, "MD", "md@company.com", Role.MD, acme);
        UserEntity emp = user(1L, "Amit", "amit@company.com", Role.EMPLOYEE, acme);

        when(userRepository.findByEmailIgnoreCase("md@company.com")).thenReturn(Optional.of(md));
        when(userRepository.findById(1L)).thenReturn(Optional.of(emp));
        when(departmentRepository.findById(10L)).thenReturn(Optional.of(dept));
        when(userRepository.save(any(UserEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        UserResponse res = organizationService.updateEmployeeOrg(
                1L,
                new UpdateUserOrgRequest(Role.SUPERVISOR, 10L, null, "Sales Lead", true),
                "md@company.com"
        );

        assertEquals("SUPERVISOR", res.role());
        assertEquals(10L, res.departmentId());
        assertEquals("Sales", res.departmentName());
        assertEquals("Sales Lead", res.designation());
    }

    @Test
    void getMyOrgShouldHideJoinCodeFromEmployees() {
        Organisation acme = org(1L, "Acme", "ACME-SECRET");
        UserEntity emp = user(1L, "Amit", "amit@company.com", Role.EMPLOYEE, acme);
        when(userRepository.findByEmailIgnoreCase("amit@company.com")).thenReturn(Optional.of(emp));

        OrganisationResponse res = organizationService.getMyOrg("amit@company.com");
        assertEquals("Acme", res.name());
        assertNull(res.joinCode());
    }

    @Test
    void getJuniorsShouldReturnDirectAndIndirectReportsBatched() {
        Organisation acme = org(1L, "Acme", "ACME-1");
        UserEntity md = user(1L, "MD", "md@company.com", Role.MD, acme);
        UserEntity sup = user(2L, "Supervisor", "sup@company.com", Role.SUPERVISOR, acme);
        sup.setManager(md);
        UserEntity emp = user(3L, "Employee", "emp@company.com", Role.EMPLOYEE, acme);
        emp.setManager(sup);

        when(userRepository.findByEmailIgnoreCase("md@company.com")).thenReturn(Optional.of(md));
        when(userRepository.findByOrganisationIdAndManagerIdInOrderByUsernameAsc(1L, List.of(1L)))
                .thenReturn(List.of(sup));
        when(userRepository.findByOrganisationIdAndManagerIdInOrderByUsernameAsc(1L, List.of(2L)))
                .thenReturn(List.of(emp));
        when(userRepository.findByOrganisationIdAndManagerIdInOrderByUsernameAsc(1L, List.of(3L)))
                .thenReturn(List.of());

        List<UserResponse> juniors = organizationService.getJuniorsForUser("md@company.com");
        assertEquals(2, juniors.size());
    }

    @Test
    void claimInitialMdRoleShouldFailIfExecutiveAlreadyExists() {
        Organisation acme = org(1L, "Acme", "ACME-1");
        UserEntity emp = user(1L, "Amit", "someone@company.com", Role.EMPLOYEE, acme);
        when(userRepository.findByEmailIgnoreCase("someone@company.com")).thenReturn(Optional.of(emp));
        when(organisationRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(acme));
        when(userRepository.countByOrganisationIdAndRoleIn(eq(1L), any())).thenReturn(1L);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> organizationService.claimInitialMdRole("someone@company.com")
        );
        assertEquals(409, ex.getStatusCode().value());
    }
}
