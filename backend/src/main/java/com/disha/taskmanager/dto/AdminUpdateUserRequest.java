package com.disha.taskmanager.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AdminUpdateUserRequest(
        @NotBlank(message = "Username is required")
        @Size(min = 2, max = 100, message = "Username must be 2-100 characters")
        String username,

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email")
        @Size(max = 255, message = "Email too long")
        String email,

        @Size(min = 8, max = 72, message = "Password must be 8-72 characters")
        String password
) {}
