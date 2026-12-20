package com.disha.taskmanager.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SignupRequest(

        @NotBlank(message = "Username is required")
        String username,

        @Email(message = "Enter a valid email")
        @NotBlank(message = "Email is required")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 6, message = "Password must be at least 6 characters")
        String password,

        Long departmentId,

        String designation,

        /**
         * Role requested at signup: "MD" or "EMPLOYEE" (default).
         * Only the first MD in the system is allowed; subsequent MD requests
         * are automatically downgraded to EMPLOYEE.
         */
        String role

) {
    public SignupRequest(String username, String email, String password) {
        this(username, email, password, null, null, null);
    }
}
