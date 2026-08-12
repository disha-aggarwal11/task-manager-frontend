package com.disha.taskmanager.util;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;

public class CookieUtil {

    private CookieUtil() {
    }

    public static void addRefreshTokenCookie(
            HttpServletResponse response,
            String refreshToken,
            boolean rememberMe
    ) {
        Cookie cookie = new Cookie(
                "refreshToken",
                refreshToken
        );

        cookie.setHttpOnly(true);
        cookie.setSecure(false);
        cookie.setPath("/");
        int maxAge = rememberMe ? 30 * 24 * 60 * 60 : 7 * 24 * 60 * 60;
        cookie.setMaxAge(maxAge);

        response.addCookie(cookie);
    }

    public static void addRefreshTokenCookie(
            HttpServletResponse response,
            String refreshToken
    ) {
        addRefreshTokenCookie(response, refreshToken, false);
    }

    public static void clearRefreshTokenCookie(
            HttpServletResponse response
    ) {

        Cookie cookie = new Cookie(
                "refreshToken",
                null
        );

        cookie.setHttpOnly(true);
        cookie.setSecure(false);
        cookie.setPath("/");
        cookie.setMaxAge(0);

        response.addCookie(cookie);
    }

}