package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.DepartmentRequest;
import com.disha.taskmanager.dto.DepartmentResponse;
import com.disha.taskmanager.entity.Department;
import com.disha.taskmanager.repository.DepartmentRepository;
import com.disha.taskmanager.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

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

    @InjectMocks
    private DepartmentService departmentService;

    @Test
    void createDepartmentShouldNormalizeCodeAndSave() {
        when(departmentRepository.existsByNameIgnoreCase("Accounts")).thenReturn(false);
        when(departmentRepository.existsByCodeIgnoreCase("ACC")).thenReturn(false);
        when(departmentRepository.save(any(Department.class))).thenAnswer(inv -> {
            Department d = inv.getArgument(0);
            d.setId(5L);
            return d;
        });
        when(userRepository.countByDepartmentId(5L)).thenReturn(0L);

        DepartmentResponse res = departmentService.createDepartment(
                new DepartmentRequest("Accounts", "acc", "Finance and billing")
        );

        assertEquals(5L, res.id());
        assertEquals("Accounts", res.name());
        assertEquals("ACC", res.code());
        assertEquals(0L, res.memberCount());
    }

    @Test
    void deleteDepartmentShouldFailWhenEmployeesAssigned() {
        Department dept = new Department("Sales", "SALES", null);
        dept.setId(2L);

        when(departmentRepository.findById(2L)).thenReturn(Optional.of(dept));
        when(userRepository.countByDepartmentId(2L)).thenReturn(3L);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> departmentService.deleteDepartment(2L)
        );
        assertEquals(409, ex.getStatusCode().value());
        verify(departmentRepository, never()).delete(any());
    }
}
