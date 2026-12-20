package com.disha.taskmanager.dto;

import com.disha.taskmanager.entity.Department;
import com.disha.taskmanager.entity.Organisation;
import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.UserEntity;

import java.time.LocalDateTime;

public record UserResponse(
        Long id,
        String username,
        String email,
        LocalDateTime createdAt,
        String role,
        String designation,
        Long departmentId,
        String departmentName,
        Long managerId,
        String managerName,
        boolean active,
        Long organisationId,
        String organisationName,
        String joinCode
) {
    public UserResponse(Long id, String username, String email) {
        this(id, username, email, null, Role.EMPLOYEE.name(), null, null, null, null, null, true, null, null, null);
    }

    public UserResponse(Long id, String username, String email, LocalDateTime createdAt) {
        this(id, username, email, createdAt, Role.EMPLOYEE.name(), null, null, null, null, null, true, null, null, null);
    }

    public static UserResponse from(UserEntity user) {
        Department dept = user.getDepartment();
        UserEntity manager = user.getManager();
        Role role = user.getRole() != null ? user.getRole() : Role.EMPLOYEE;
        Organisation org = user.getOrganisation();

        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getCreatedAt(),
                role.name(),
                user.getDesignation(),
                dept != null ? dept.getId() : null,
                dept != null ? dept.getName() : null,
                manager != null ? manager.getId() : null,
                manager != null ? manager.getUsername() : null,
                user.isActiveAccount(),
                org != null ? org.getId() : null,
                org != null ? org.getName() : null,
                org != null ? org.getJoinCode() : null
        );
    }
}
