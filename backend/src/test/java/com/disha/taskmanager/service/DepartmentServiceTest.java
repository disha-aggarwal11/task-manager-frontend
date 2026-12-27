package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.DepartmentRequest;
import com.disha.taskmanager.dto.DepartmentResponse;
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
class DepartmentServiceTest {

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private OrganisationRepository organisationRepository;

    @InjectMocks
    private DepartmentService departmentService;

    private UserEntity mdUser(Organisation org) {
        UserEntity u = new UserEntity(1L, "MD", "md@company.com", "pw");
        u.setRole(Role.MD);
        u.setOrganisation(org);
        return u;
    }

    @Test
    void createDepartmentShouldNormalizeCodeAndSave() {
        Organisation org = new Organisation("Acme", "ACME-1111");
        org.setId(10L);
        when(userRepository.findByEmailIgnoreCase("md@company.com")).thenReturn(Optional.of(mdUser(org)));
        when(departmentRepository.existsByOrganisationIdAndNameIgnoreCase(10L, "Accounts")).thenReturn(false);
        when(departmentRepository.existsByOrganisationIdAndCodeIgnoreCase(10L, "ACC")).thenReturn(false);
        when(departmentRepository.save(any(Department.class))).thenAnswer(inv -> {
            Department d = inv.getArgument(0);
            d.setId(5L);
            return d;
        });

        DepartmentResponse res = departmentService.createDepartment(
                new DepartmentRequest("Accounts", "acc", "Finance and billing"),
                "md@company.com"
        );

        assertEquals(5L, res.id());
        assertEquals("Accounts", res.name());
        assertEquals("ACC", res.code());
        assertEquals(0L, res.memberCount());
    }

    @Test
    void deleteDepartmentShouldFailWhenEmployeesAssigned() {
        Organisation org = new Organisation("Acme", "ACME-1111");
        org.setId(10L);
        Department dept = new Department("Sales", "SALES", null);
        dept.setId(2L);
        dept.setOrganisation(org);

        when(userRepository.findByEmailIgnoreCase("md@company.com")).thenReturn(Optional.of(mdUser(org)));
        when(departmentRepository.findById(2L)).thenReturn(Optional.of(dept));
        when(userRepository.countByDepartmentId(2L)).thenReturn(3L);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> departmentService.deleteDepartment(2L, "md@company.com")
        );
        assertEquals(409, ex.getStatusCode().value());
        verify(departmentRepository, never()).delete(any());
    }

    @Test
    void getPublicDepartmentsShouldUseOrgCodeLookupAndHideMemberCount() {
        Organisation org = new Organisation("Acme", "ACME-1111");
        org.setId(10L);
        Department dept = new Department("Engineering", "ENG", "Tech");
        dept.setId(3L);
        dept.setOrganisation(org);

        when(organisationRepository.findByJoinCodeIgnoreCase("ACME-1111")).thenReturn(Optional.of(org));
        when(departmentRepository.findByOrganisationIdOrderByNameAsc(10L)).thenReturn(List.of(dept));

        List<DepartmentResponse> result = departmentService.getPublicDepartments("ACME-1111");

        assertEquals(1, result.size());
        assertEquals("Engineering", result.get(0).name());
        assertEquals(0L, result.get(0).memberCount());
        verify(departmentRepository, never()).findAllByOrderByNameAsc();
    }
}
