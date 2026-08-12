package com.disha.taskmanager.dto;

public record LoginRequest(
        String email,
        String password,
        Boolean rememberMe
) {
    public LoginRequest(String email, String password) {
        this(email, password, false);
    }
}

