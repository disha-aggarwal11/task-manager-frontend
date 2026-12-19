package com.disha.taskmanager.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProgressRequest(
        @NotBlank(message = "Progress details are required")
        @Size(max = 2000, message = "Progress details must be at most 2000 characters")
        String progressDetails
) {}
