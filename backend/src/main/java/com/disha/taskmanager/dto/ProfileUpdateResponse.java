package com.disha.taskmanager.dto;

import java.time.LocalDateTime;

public record ProfileUpdateResponse(
        Long id,
        String username,
        String email,
        LocalDateTime createdAt,
        String accessToken
) {}
