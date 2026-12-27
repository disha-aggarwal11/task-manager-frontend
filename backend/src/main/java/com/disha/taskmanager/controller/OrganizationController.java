package com.disha.taskmanager.controller;

import com.disha.taskmanager.dto.OrgSummaryResponse;
import com.disha.taskmanager.dto.OrganisationResponse;
import com.disha.taskmanager.dto.UpdateUserOrgRequest;
import com.disha.taskmanager.dto.UserResponse;
import com.disha.taskmanager.service.OrganizationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/org")
public class OrganizationController {

    private final OrganizationService service;

    public OrganizationController(OrganizationService service) {
        this.service = service;
    }

    /** All active users in caller's org except self — for task/info assignment forms. */
    @GetMapping("/my-team")
    public List<UserResponse> getMyTeam(Authentication auth) {
        return service.getMyTeam(email(auth));
    }

    /** Full org directory with optional filters — for the Organisation management page. */
    @GetMapping("/directory")
    public List<UserResponse> getDirectory(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String search,
            Authentication auth) {
        return service.getDirectory(departmentId, role, search, false, email(auth));
    }

    /** All employees inc. inactive — MD-only Organisation management. */
    @GetMapping("/employees")
    public List<UserResponse> getAllEmployees(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String search,
            Authentication auth) {
        return service.getDirectory(departmentId, role, search, true, email(auth));
    }

    /** Summary stats for the caller's org. */
    @GetMapping("/summary")
    public OrgSummaryResponse getSummary(Authentication auth) {
        return service.getSummary(email(auth));
    }

    /** Returns this org's name and joinCode so the MD can share it with employees. */
    @GetMapping("/my-org")
    public OrganisationResponse getMyOrg(Authentication auth) {
        return service.getMyOrg(email(auth));
    }

    /** Caller's direct + indirect juniors (org-aware through manager hierarchy). */
    @GetMapping("/juniors")
    public List<UserResponse> getJuniors(Authentication auth) {
        return service.getJuniorsForUser(email(auth));
    }

    @PutMapping("/employees/{id}")
    public ResponseEntity<UserResponse> updateEmployeeOrg(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserOrgRequest request,
            Authentication auth) {
        return ResponseEntity.ok(service.updateEmployeeOrg(id, request, email(auth)));
    }

    @PostMapping("/bootstrap-md")
    public ResponseEntity<UserResponse> claimInitialMdRole(Authentication auth) {
        return ResponseEntity.ok(service.claimInitialMdRole(email(auth)));
    }

    private String email(Authentication auth) {
        if (auth == null || auth.getName() == null)
            throw new RuntimeException("Authentication required");
        return auth.getName();
    }
}
