package com.disha.taskmanager.dto;

import com.disha.taskmanager.entity.TaskEntity;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record TaskRequest(

        @NotBlank(message = "Title is required")
        @Size(max = 500, message = "Title must be at most 500 characters")
        String title,

        @NotBlank(message = "Description is required")
        @Size(max = 4000, message = "Description must be at most 4000 characters")
        String description,

        Boolean completed,

        LocalDate dueDate,

        String priority,

        String status,

        LocalDate dateGiven,

        Integer dueDays,

        @Size(max = 2000, message = "Progress details must be at most 2000 characters")
        String progressDetails,

        LocalDate completedAt,

        @Size(max = 1000, message = "Reason for delay must be at most 1000 characters")
        String reasonForDelay,

        @Size(max = 500, message = "Audio URL too long")
        @Pattern(regexp = "^$|/files/audio/[a-zA-Z0-9._-]+", message = "Invalid audio URL")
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
