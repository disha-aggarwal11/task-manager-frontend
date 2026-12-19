package com.disha.taskmanager.dto;

import java.time.LocalDate;

public record CompleteTaskRequest(
        LocalDate completedAt,
        String reasonForDelay,
        String progressDetails
) {}
