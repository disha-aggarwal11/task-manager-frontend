package com.disha.taskmanager.dto;

import com.disha.taskmanager.entity.InformationEntity;

import java.time.LocalDate;

public record InformationResponse(
        Long id,
        LocalDate date,
        String informationDetails,
        String audioUrl,
        Long givenById,
        String givenByName,
        String givenByDepartment,
        Long recipientId,
        String recipientName,
        String recipientDepartment
) {
    public static InformationResponse from(InformationEntity e) {
        String givenByDept = e.getGivenBy() != null && e.getGivenBy().getDepartment() != null
                ? e.getGivenBy().getDepartment().getName() : null;
        String recipientDept = e.getRecipient() != null && e.getRecipient().getDepartment() != null
                ? e.getRecipient().getDepartment().getName() : null;

        return new InformationResponse(
                e.getId(),
                e.getInfoDate(),
                e.getInformationDetails(),
                e.getAudioUrl(),
                e.getGivenBy() != null ? e.getGivenBy().getId() : null,
                e.getGivenBy() != null ? e.getGivenBy().getUsername() : null,
                givenByDept,
                e.getRecipient() != null ? e.getRecipient().getId() : null,
                e.getRecipient() != null ? e.getRecipient().getUsername() : null,
                recipientDept
        );
    }
}
