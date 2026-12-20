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
         * "MD" or "EMPLOYEE".
         * MD → creates a new organisation (requires orgName).
         * EMPLOYEE → joins an existing organisation (requires orgCode).
         */
        String role,

        /** Required when role = MD. The company / group name. */
        String orgName,

        /** Required when role = EMPLOYEE. The join code shared by the MD. */
        String orgCode

) {
    public SignupRequest(String username, String email, String password) {
        this(username, email, password, null, null, null, null, null);
    }
}
