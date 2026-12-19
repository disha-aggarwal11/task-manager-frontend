package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.UpdateUserOrgRequest;
import com.disha.taskmanager.dto.UserResponse;
import com.disha.taskmanager.entity.Department;
import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.DepartmentRepository;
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

    @InjectMocks
    private OrganizationService organizationService;

    @Test
    void updateEmployeeOrgShouldRejectSelfAsManager() {
        UserEntity emp = new UserEntity(1L, "Ravi", "ravi@company.com", "pw");
        emp.setRole(Role.EMPLOYEE);

        when(userRepository.findById(1L)).thenReturn(Optional.of(emp));

        UpdateUserOrgRequest req = new UpdateUserOrgRequest(null, null, 1L, null, null);
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> organizationService.updateEmployeeOrg(1L, req)
        );
        assertEquals(400, ex.getStatusCode().value());
    }

    @Test
    void updateEmployeeOrgShouldRejectCircularManagerHierarchy() {
        UserEntity manager = new UserEntity(1L, "Manager", "m@company.com", "pw");
        UserEntity junior = new UserEntity(2L, "Junior", "j@company.com", "pw");
        junior.setManager(manager);

        when(userRepository.findById(1L)).thenReturn(Optional.of(manager));
        when(userRepository.findById(2L)).thenReturn(Optional.of(junior));

        UpdateUserOrgRequest req = new UpdateUserOrgRequest(null, null, 2L, null, null);
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> organizationService.updateEmployeeOrg(1L, req)
        );
        assertEquals(400, ex.getStatusCode().value());
        assertTrue(ex.getReason().toLowerCase().contains("circular"));
    }

    @Test
    void updateEmployeeOrgShouldAssignDepartmentAndRole() {
        Department dept = new Department("Sales", "SALES", "Sales team");
        dept.setId(10L);

        UserEntity emp = new UserEntity(1L, "Amit", "amit@company.com", "pw");
        emp.setRole(Role.EMPLOYEE);

        when(userRepository.findById(1L)).thenReturn(Optional.of(emp));
        when(departmentRepository.findById(10L)).thenReturn(Optional.of(dept));
        when(userRepository.save(any(UserEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        UserResponse res = organizationService.updateEmployeeOrg(
                1L,
                new UpdateUserOrgRequest(Role.SUPERVISOR, 10L, null, "Sales Lead", true)
        );

        assertEquals("SUPERVISOR", res.role());
        assertEquals(10L, res.departmentId());
        assertEquals("Sales", res.departmentName());
        assertEquals("Sales Lead", res.designation());
    }

    @Test
    void getJuniorsShouldReturnDirectAndIndirectReportsSafely() {
        UserEntity md = new UserEntity(1L, "MD", "md@company.com", "pw");
        UserEntity sup = new UserEntity(2L, "Supervisor", "sup@company.com", "pw");
        sup.setManager(md);
        UserEntity emp = new UserEntity(3L, "Employee", "emp@company.com", "pw");
        emp.setManager(sup);

        when(userRepository.findByEmailIgnoreCase("md@company.com")).thenReturn(Optional.of(md));
        when(userRepository.findByManagerIdOrderByUsernameAsc(1L)).thenReturn(List.of(sup));
        when(userRepository.findByManagerIdOrderByUsernameAsc(2L)).thenReturn(List.of(emp));
        when(userRepository.findByManagerIdOrderByUsernameAsc(3L)).thenReturn(List.of());

        List<UserResponse> juniors = organizationService.getJuniorsForUser("md@company.com");
        assertEquals(2, juniors.size());
    }

    @Test
    void claimInitialMdRoleShouldFailIfExecutiveAlreadyExists() {
        when(userRepository.countByRoleIn(any())).thenReturn(1L);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> organizationService.claimInitialMdRole("someone@company.com")
        );
        assertEquals(409, ex.getStatusCode().value());
    }
}
