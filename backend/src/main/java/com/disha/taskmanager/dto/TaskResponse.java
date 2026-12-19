package com.disha.taskmanager.dto;

import java.time.LocalDate;

public record TaskResponse(

        Long id,

        String title,

        String description,

        boolean completed,

        LocalDate dueDate,

        String priority,

        String status

) {
    public TaskResponse(Long id, String title, String description, boolean completed) {
        this(id, title, description, completed, null, "MEDIUM", completed ? "COMPLETED" : "PENDING");
    }

    public TaskResponse(Long id, String title, String description, boolean completed, LocalDate dueDate) {
        this(id, title, description, completed, dueDate, "MEDIUM", completed ? "COMPLETED" : "PENDING");
    }
}
