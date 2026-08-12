package com.disha.taskmanager.dto;

public record LoginResponse(
        String accessToken,
        String refreshToken,
        UserResponse user
) {
    public LoginResponse(String accessToken, String refreshToken) {
        this(accessToken, refreshToken, null);
    }
}