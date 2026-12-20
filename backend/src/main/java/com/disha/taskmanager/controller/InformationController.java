package com.disha.taskmanager.controller;

import com.disha.taskmanager.dto.BroadcastInformationRequest;
import com.disha.taskmanager.dto.InformationResponse;
import com.disha.taskmanager.service.InformationService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/information")
public class InformationController {

    private final InformationService service;

    public InformationController(InformationService service) {
        this.service = service;
    }

    /**
     * POST /information/broadcast
     * Broadcast information to a person, department, or entire organisation.
     * Body: { date, informationDetails, audioUrl, targetType, departmentId, employeeIds }
     */
    @PostMapping("/broadcast")
    public List<InformationResponse> broadcast(
            @Valid @RequestBody BroadcastInformationRequest request,
            Authentication authentication) {
        return service.broadcast(request, requireEmail(authentication));
    }

    /**
     * GET /information/sent
     * Returns all information entries sent by the current user, newest first.
     */
    @GetMapping("/sent")
    public List<InformationResponse> getSent(Authentication authentication) {
        return service.getSentByMe(requireEmail(authentication));
    }

    /**
     * GET /information/received
     * Returns all information entries received by the current user, newest first.
     */
    @GetMapping("/received")
    public List<InformationResponse> getReceived(Authentication authentication) {
        return service.getReceivedByMe(requireEmail(authentication));
    }

    private String requireEmail(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("Authentication required");
        }
        return authentication.getName();
    }
}
