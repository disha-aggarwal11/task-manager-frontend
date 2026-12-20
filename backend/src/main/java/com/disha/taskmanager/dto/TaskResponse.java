package com.disha.taskmanager.dto;

import com.disha.taskmanager.entity.TaskEntity;
import com.disha.taskmanager.entity.UserEntity;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

public record TaskResponse(
        Long id,
        String title,
        String description,
        boolean completed,
        LocalDate dueDate,
        String priority,
        String status,
        LocalDate dateGiven,
        Integer dueDays,
        String progressDetails,
        LocalDate completedAt,
        String reasonForDelay,
        String audioUrl,
        String assignmentBatchId,
        boolean interDept,
        int reminderCount,
        LocalDateTime lastRemindedAt,
        long overduePeriod,
        long extraDaysTaken,
        Long assignedById,
        String assignedByName,
        String assignedByRole,
        String assignedByDepartment,
        Long assignedToId,
        String assignedToName,
        String assignedToDepartment
) {
    public TaskResponse(Long id, String title, String description, boolean completed) {
        this(id, title, description, completed, null, "MEDIUM", completed ? "COMPLETED" : "PENDING");
    }

    public TaskResponse(Long id, String title, String description, boolean completed, LocalDate dueDate) {
        this(id, title, description, completed, dueDate, "MEDIUM", completed ? "COMPLETED" : "PENDING");
    }

    public TaskResponse(
            Long id,
            String title,
            String description,
            boolean completed,
            LocalDate dueDate,
            String priority,
            String status
    ) {
        this(
                id, title, description, completed, dueDate, priority, status,
                null, null, null, null, null, null, null, false, 0, null,
                0L, 0L, null, null, null, null, null, null, null
        );
    }

    public static TaskResponse from(TaskEntity task) {
        boolean completed = task.isCompleted();
        LocalDate dueDate = task.getDueDate();
        LocalDate completedAt = task.getCompletedAt();
        LocalDate today = LocalDate.now();

        long overduePeriod = 0L;
        if (!completed && dueDate != null && today.isAfter(dueDate)) {
            overduePeriod = ChronoUnit.DAYS.between(dueDate, today);
        }

        long extraDaysTaken = 0L;
        if (completed && dueDate != null && completedAt != null && completedAt.isAfter(dueDate)) {
            extraDaysTaken = ChronoUnit.DAYS.between(dueDate, completedAt);
        }

        UserEntity assignedBy = task.getAssignedBy();
        UserEntity assignedTo = task.getAssignedTo() != null ? task.getAssignedTo() : task.getUser();

        String assignedByDept = null;
        if (assignedBy != null && assignedBy.getDepartment() != null) {
            assignedByDept = assignedBy.getDepartment().getName();
        }

        String assignedToDept = null;
        if (assignedTo != null && assignedTo.getDepartment() != null) {
            assignedToDept = assignedTo.getDepartment().getName();
        }

        return new TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                completed,
                dueDate,
                task.getPriority(),
                completed ? "COMPLETED" : "PENDING",
                task.getDateGiven(),
                task.getDueDays(),
                task.getProgressDetails(),
                completedAt,
                task.getReasonForDelay(),
                task.getAudioUrl(),
                task.getAssignmentBatchId(),
                Boolean.TRUE.equals(task.getInterDept()),
                task.getReminderCount(),
                task.getLastRemindedAt(),
                overduePeriod,
                extraDaysTaken,
                assignedBy != null ? assignedBy.getId() : null,
                assignedBy != null ? assignedBy.getUsername() : null,
                assignedBy != null && assignedBy.getRole() != null ? assignedBy.getRole().name() : null,
                assignedByDept,
                assignedTo != null ? assignedTo.getId() : null,
                assignedTo != null ? assignedTo.getUsername() : null,
                assignedToDept
        );
    }
}
