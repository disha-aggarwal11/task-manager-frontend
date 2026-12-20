package com.disha.taskmanager.dto;

import java.time.LocalDateTime;

public record ProfileUpdateResponse(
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
        String joinCode,
        String accessToken
) {}
