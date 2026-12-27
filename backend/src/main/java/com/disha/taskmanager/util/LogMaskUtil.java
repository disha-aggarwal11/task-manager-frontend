package com.disha.taskmanager.util;

/**
 * Utility helpers to mask PII and secrets before writing log lines.
 */
public final class LogMaskUtil {

    private LogMaskUtil() {
    }

    public static String maskEmail(String email) {
        if (email == null || email.isBlank()) {
            return "<empty>";
        }
        String trimmed = email.trim();
        int at = trimmed.indexOf('@');
        if (at <= 0) {
            return "***";
        }
        String local = trimmed.substring(0, at);
        String domain = trimmed.substring(at);
        if (local.length() == 1) {
            return "*" + domain;
        }
        return local.charAt(0) + "***" + domain;
    }

    /**
     * Masks sensitive path segments such as password reset tokens.
     */
    public static String maskPath(String path) {
        if (path == null) {
            return "";
        }
        if (path.startsWith("/auth/reset-password/")) {
            return "/auth/reset-password/***";
        }
        return path;
    }
}
