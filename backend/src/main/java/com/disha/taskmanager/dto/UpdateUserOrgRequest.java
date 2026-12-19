package com.disha.taskmanager.dto;

import com.disha.taskmanager.entity.Role;

public record UpdateUserOrgRequest(
        Role role,
        Long departmentId,
        Long managerId,
        String designation,
        Boolean active
) {}
