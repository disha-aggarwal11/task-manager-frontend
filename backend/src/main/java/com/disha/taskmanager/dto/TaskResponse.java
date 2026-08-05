package com.disha.taskmanager.dto;

import java.time.LocalDate;

public record TaskResponse(

        Long id,

        String title,

        String description,

        boolean completed,

        LocalDate dueDate

) {
    public TaskResponse(Long id, String title, String description, boolean completed) {
        this(id, title, description, completed, null);
    }
}
