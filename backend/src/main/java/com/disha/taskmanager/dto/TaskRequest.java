package com.disha.taskmanager.dto;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

public record TaskRequest(

        @NotBlank(message = "Title is required")
        String title,

        @NotBlank(message = "Description is required")
        String description,

        boolean completed,

        LocalDate dueDate

) {
    public TaskRequest(String title, String description, boolean completed) {
        this(title, description, completed, null);
    }
}
