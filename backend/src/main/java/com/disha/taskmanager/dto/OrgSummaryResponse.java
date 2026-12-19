package com.disha.taskmanager.dto;

public record OrgSummaryResponse(
        long totalEmployees,
        long activeEmployees,
        long totalDepartments,
        long totalSupervisors,
        long totalMds,
        boolean hasExecutive
) {}
