package com.disha.taskmanager.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email")
        @Size(max = 255, message = "Email too long")
        String email,

        @NotBlank(message = "Password is required")
        @Size(max = 72, message = "Password too long")
        String password,

        Boolean rememberMe
) {
    public LoginRequest(String email, String password) {
        this(email, password, false);
    }
}
