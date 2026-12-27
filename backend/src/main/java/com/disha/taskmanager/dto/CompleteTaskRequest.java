package com.disha.taskmanager.dto;

import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CompleteTaskRequest(
        LocalDate completedAt,
        @Size(max = 1000, message = "Reason for delay must be at most 1000 characters")
        String reasonForDelay,
        @Size(max = 2000, message = "Progress details must be at most 2000 characters")
        String progressDetails
) {}
