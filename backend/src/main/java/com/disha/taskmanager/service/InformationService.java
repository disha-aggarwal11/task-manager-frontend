package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.BroadcastInformationRequest;
import com.disha.taskmanager.dto.InformationResponse;
import com.disha.taskmanager.entity.InformationEntity;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.InformationRepository;
import com.disha.taskmanager.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.*;

@Service
public class InformationService {

    private final InformationRepository informationRepository;
    private final UserRepository userRepository;

    public InformationService(InformationRepository informationRepository, UserRepository userRepository) {
        this.informationRepository = informationRepository;
        this.userRepository = userRepository;
    }

    private UserEntity getUser(String email) {
        if (email == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    /**
     * Broadcast an information entry to one or more recipients.
     * Returns one InformationResponse per recipient created.
     */
    @Transactional
    public List<InformationResponse> broadcast(BroadcastInformationRequest request, String senderEmail) {
        UserEntity sender = getUser(senderEmail);
        if (sender.getOrganisation() == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Your account is not linked to any organisation.");
        Long orgId = sender.getOrganisation().getId();

        List<UserEntity> recipients = resolveRecipients(
                request.targetType(), request.departmentId(), request.employeeIds(), orgId);

        if (recipients.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No active recipients found for the given selection.");
        }

        LocalDate infoDate = request.date() != null ? request.date() : LocalDate.now();
        String details = request.informationDetails().trim();
        String audioUrl = (request.audioUrl() != null && !request.audioUrl().isBlank())
                ? request.audioUrl().trim() : null;

        List<InformationEntity> toSave = new ArrayList<>();
        for (UserEntity recipient : recipients) {
            InformationEntity entry = new InformationEntity();
            entry.setInfoDate(infoDate);
            entry.setInformationDetails(details);
            entry.setAudioUrl(audioUrl);
            entry.setGivenBy(sender);
            entry.setRecipient(recipient);
            toSave.add(entry);
        }

        return informationRepository.saveAll(toSave)
                .stream()
                .map(InformationResponse::from)
                .toList();
    }

    /** Information sent BY the current user, newest first. */
    @Transactional(readOnly = true)
    public List<InformationResponse> getSentByMe(String senderEmail) {
        UserEntity sender = getUser(senderEmail);
        return informationRepository
                .findByGivenByIdOrderByInfoDateDescIdDesc(sender.getId())
                .stream()
                .map(InformationResponse::from)
                .toList();
    }

    /** Information received BY the current user, newest first. */
    @Transactional(readOnly = true)
    public List<InformationResponse> getReceivedByMe(String recipientEmail) {
        UserEntity recipient = getUser(recipientEmail);
        return informationRepository
                .findByRecipientIdOrderByInfoDateDescIdDesc(recipient.getId())
                .stream()
                .map(InformationResponse::from)
                .toList();
    }

    private List<UserEntity> resolveRecipients(String targetType, Long departmentId,
                                               List<Long> employeeIds, Long orgId) {
        String type = targetType != null ? targetType.trim().toUpperCase() : "EMPLOYEES";
        Map<Long, UserEntity> unique = new LinkedHashMap<>();

        switch (type) {
            case "ALL" -> userRepository.findByOrganisationIdAndActiveIsTrueOrderByUsernameAsc(orgId)
                    .forEach(u -> unique.put(u.getId(), u));

            case "DEPARTMENT" -> {
                if (departmentId == null)
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Department selection is required.");
                userRepository.findByOrganisationIdAndDepartmentIdOrderByUsernameAsc(orgId, departmentId)
                        .stream().filter(UserEntity::isActiveAccount)
                        .forEach(u -> unique.put(u.getId(), u));
            }

            case "EMPLOYEES" -> {
                if (employeeIds == null || employeeIds.isEmpty())
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Please select at least one employee.");
                for (UserEntity u : userRepository.findAllById(employeeIds)) {
                    if (u.isActiveAccount() && u.getOrganisation() != null
                            && u.getOrganisation().getId().equals(orgId))
                        unique.put(u.getId(), u);
                }
            }

            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Invalid targetType. Use ALL, DEPARTMENT, or EMPLOYEES.");
        }

        return new ArrayList<>(unique.values());
    }
}
