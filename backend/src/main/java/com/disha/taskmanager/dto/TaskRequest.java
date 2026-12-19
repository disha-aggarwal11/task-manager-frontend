package com.disha.taskmanager.dto;

import com.disha.taskmanager.entity.TaskEntity;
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

        String status,

        LocalDate dateGiven,

        Integer dueDays,

        String progressDetails,

        LocalDate completedAt,

        String reasonForDelay,

        String audioUrl

) {
    public TaskRequest(String title, String description, boolean completed) {
        this(title, description, completed, null, "MEDIUM", null, null, null, null, null, null, null);
    }

    public TaskRequest(String title, String description, boolean completed, LocalDate dueDate) {
        this(title, description, completed, dueDate, "MEDIUM", null, null, null, null, null, null, null);
    }

    public TaskRequest(
            String title,
            String description,
            Boolean completed,
            LocalDate dueDate,
            String priority,
            String status
    ) {
        this(title, description, completed, dueDate, priority, status, null, null, null, null, null, null);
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
        return TaskEntity.normalizePriority(priority);
    }
}
