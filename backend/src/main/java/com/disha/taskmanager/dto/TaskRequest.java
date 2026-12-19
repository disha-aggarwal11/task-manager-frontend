package com.disha.taskmanager.dto;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

public record TaskRequest(

        @NotBlank(message = "Title is required")
        String title,

        @NotBlank(message = "Description is required")
        String description,

        Boolean completed,

        LocalDate dueDate,

        String priority,

        String status

) {
    public TaskRequest(String title, String description, boolean completed) {
        this(title, description, completed, null, "MEDIUM", null);
    }

    public TaskRequest(String title, String description, boolean completed, LocalDate dueDate) {
        this(title, description, completed, dueDate, "MEDIUM", null);
    }

    public boolean resolveCompleted(boolean defaultValue) {
        if (completed != null) {
            return completed;
        }
        if (status != null && !status.isBlank()) {
            return "COMPLETED".equalsIgnoreCase(status.trim());
        }
        return defaultValue;
    }

    public String resolvePriority(String defaultValue) {
        if (priority == null || priority.isBlank()) {
            return defaultValue;
        }
        String normalized = priority.trim().toUpperCase();
        if ("HIGH".equals(normalized) || "MEDIUM".equals(normalized) || "LOW".equals(normalized)) {
            return normalized;
        }
        return defaultValue;
    }
}
