package com.disha.taskmanager.util;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;

import java.time.Duration;

/**
 * Helper for setting and clearing the HttpOnly refresh token cookie
 * with explicit Secure and SameSite attributes.
 */
public final class CookieUtil {

    public static final String REFRESH_COOKIE_NAME = "refreshToken";

    private CookieUtil() {
    }

    public static void addRefreshTokenCookie(
            HttpServletResponse response,
            String refreshToken,
            boolean rememberMe,
            boolean secure,
            String sameSite
    ) {
        Duration maxAge = rememberMe ? Duration.ofDays(30) : Duration.ofDays(7);
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, refreshToken)
                .httpOnly(true)
                .secure(secure)
                .sameSite(normalizeSameSite(sameSite))
                .path("/")
                .maxAge(maxAge)
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    public static void addRefreshTokenCookie(
            HttpServletResponse response,
            String refreshToken,
            boolean rememberMe
    ) {
        addRefreshTokenCookie(response, refreshToken, rememberMe, false, "Lax");
    }

    public static void addRefreshTokenCookie(
            HttpServletResponse response,
            String refreshToken
    ) {
        addRefreshTokenCookie(response, refreshToken, false, false, "Lax");
    }

    public static void clearRefreshTokenCookie(
            HttpServletResponse response,
            boolean secure,
            String sameSite
    ) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secure)
                .sameSite(normalizeSameSite(sameSite))
                .path("/")
                .maxAge(Duration.ZERO)
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    public static void clearRefreshTokenCookie(HttpServletResponse response) {
        clearRefreshTokenCookie(response, false, "Lax");
    }

    private static String normalizeSameSite(String raw) {
        if (raw == null || raw.isBlank()) {
            return "Lax";
        }
        return switch (raw.trim().toLowerCase()) {
            case "strict" -> "Strict";
            case "none" -> "None";
            default -> "Lax";
        };
    }
}
