package com.disha.taskmanager.dto;

import com.disha.taskmanager.entity.TaskReminder;

import java.time.LocalDateTime;

public record ReminderResponse(
        Long id,
        Long taskId,
        String taskTitle,
        Long senderId,
        String senderName,
        String message,
        LocalDateTime sentAt,
        boolean read
) {
    public static ReminderResponse from(TaskReminder reminder) {
        return new ReminderResponse(
                reminder.getId(),
                reminder.getTask().getId(),
                reminder.getTask().getTitle(),
                reminder.getSender().getId(),
                reminder.getSender().getUsername(),
                reminder.getMessage(),
                reminder.getSentAt(),
                reminder.isRead()
        );
    }
}
