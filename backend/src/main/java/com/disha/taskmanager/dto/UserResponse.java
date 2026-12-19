package com.disha.taskmanager.dto;

import java.time.LocalDateTime;

public record UserResponse(
        Long id,
        String username,
        String email,
        LocalDateTime createdAt
) {
    public UserResponse(Long id, String username, String email) {
        this(id, username, email, null);
    }
}
