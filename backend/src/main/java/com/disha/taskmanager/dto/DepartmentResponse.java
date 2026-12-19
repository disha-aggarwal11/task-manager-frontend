package com.disha.taskmanager.dto;

import java.time.LocalDateTime;

public record DepartmentResponse(
        Long id,
        String name,
        String code,
        String description,
        long memberCount,
        LocalDateTime createdAt
) {}
