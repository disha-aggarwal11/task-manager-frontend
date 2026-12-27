package com.disha.taskmanager.dto;

import com.disha.taskmanager.entity.Role;
import jakarta.validation.constraints.Size;

public record UpdateUserOrgRequest(
        Role role,
        Long departmentId,
        Long managerId,
        @Size(max = 120, message = "Designation must be at most 120 characters")
        String designation,
        Boolean active
) {}
