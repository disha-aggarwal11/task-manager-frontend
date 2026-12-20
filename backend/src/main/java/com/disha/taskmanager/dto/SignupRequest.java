package com.disha.taskmanager.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SignupRequest(

        @NotBlank(message = "Username is required")
        @Size(min = 2, max = 100, message = "Username must be 2–100 characters")
        String username,

        @Email(message = "Enter a valid email")
        @NotBlank(message = "Email is required")
        @Size(max = 255, message = "Email too long")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 6, max = 72, message = "Password must be 6–72 characters")
        String password,

        Long departmentId,

        @Size(max = 120, message = "Designation too long")
        String designation,

        /** "MD" or "EMPLOYEE". MD creates a new org; EMPLOYEE joins by orgCode. */
        String role,

        @Size(max = 150, message = "Organisation name too long")
        String orgName,

        @Size(max = 20, message = "Invalid join code")
        String orgCode

) {
    public SignupRequest(String username, String email, String password) {
        this(username, email, password, null, null, null, null, null);
    }
}
