package com.disha.taskmanager.dto;

import java.util.List;

public record DashboardResponse(
        long totalTasks,
        long completedTasks,
        long pendingTasks,
        long overdueTasks,
        List<TaskResponse> upcomingTasks
) {}
