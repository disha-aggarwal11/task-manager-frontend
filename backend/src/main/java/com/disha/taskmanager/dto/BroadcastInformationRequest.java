package com.disha.taskmanager.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/**
 * Request body for POST /information/broadcast
 */
public record BroadcastInformationRequest(
        LocalDate date,

        @NotBlank(message = "Information details are required.")
        @Size(max = 4000, message = "Information details must be at most 4000 characters.")
        String informationDetails,

        @Size(max = 500, message = "Audio URL too long")
        @Pattern(regexp = "^$|/files/audio/[a-zA-Z0-9._-]+", message = "Invalid audio URL")
        String audioUrl,

        /** ALL | DEPARTMENT | EMPLOYEES */
        @NotBlank(message = "targetType is required.")
        String targetType,

        Long departmentId,

        @Size(max = 500, message = "Too many recipients selected")
        List<Long> employeeIds
) {}
