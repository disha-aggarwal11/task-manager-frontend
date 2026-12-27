package com.disha.taskmanager.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record AssignTaskRequest(
        @NotBlank(message = "Task title/summary is required")
        @Size(max = 500, message = "Task title must be at most 500 characters")
        String title,

        @Size(max = 4000, message = "Description must be at most 4000 characters")
        String description,

        LocalDate dateGiven,

        @Min(value = 0, message = "Due days cannot be negative")
        Integer dueDays,

        String priority,

        @Size(max = 500, message = "Audio URL too long")
        @Pattern(regexp = "^$|/files/audio/[a-zA-Z0-9._-]+", message = "Invalid audio URL")
        String audioUrl,

        String targetType, // ALL, DEPARTMENT, EMPLOYEES

        Long departmentId,

        @Size(max = 500, message = "Too many recipients selected")
        List<Long> employeeIds
) {}
