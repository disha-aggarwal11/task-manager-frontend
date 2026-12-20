package com.disha.taskmanager.dto;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;
import java.util.List;

/**
 * Request body for POST /information/broadcast
 */
public record BroadcastInformationRequest(
        LocalDate date,

        @NotBlank(message = "Information details are required.")
        String informationDetails,

        String audioUrl,

        /** ALL | DEPARTMENT | EMPLOYEES */
        @NotBlank(message = "targetType is required.")
        String targetType,

        Long departmentId,

        List<Long> employeeIds
) {}
