package com.disha.taskmanager.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;
import java.util.List;

public record AssignTaskRequest(
        @NotBlank(message = "Task title/summary is required")
        String title,

        String description,

        LocalDate dateGiven,

        @Min(value = 0, message = "Due days cannot be negative")
        Integer dueDays,

        String priority,

        String audioUrl,

        String targetType, // ALL, DEPARTMENT, EMPLOYEES

        Long departmentId,

        List<Long> employeeIds
) {}
