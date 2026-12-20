package com.disha.taskmanager.dto;

import com.disha.taskmanager.entity.Organisation;

import java.time.LocalDateTime;

public record OrganisationResponse(
        Long id,
        String name,
        String joinCode,
        LocalDateTime createdAt
) {
    public static OrganisationResponse from(Organisation org) {
        return new OrganisationResponse(org.getId(), org.getName(), org.getJoinCode(), org.getCreatedAt());
    }
}
