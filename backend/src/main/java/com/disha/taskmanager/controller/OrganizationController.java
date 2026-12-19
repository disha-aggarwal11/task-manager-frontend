package com.disha.taskmanager.controller;

import com.disha.taskmanager.dto.OrgSummaryResponse;
import com.disha.taskmanager.dto.UpdateUserOrgRequest;
import com.disha.taskmanager.dto.UserResponse;
import com.disha.taskmanager.service.OrganizationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/org")
public class OrganizationController {

    private final OrganizationService organizationService;

    public OrganizationController(OrganizationService organizationService) {
        this.organizationService = organizationService;
    }

    @GetMapping("/directory")
    public List<UserResponse> getDirectory(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String search
    ) {
        return organizationService.getDirectory(departmentId, role, search, false);
    }

    @GetMapping("/employees")
    public List<UserResponse> getAllEmployees(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String search
    ) {
        return organizationService.getDirectory(departmentId, role, search, true);
    }

    @GetMapping("/summary")
    public OrgSummaryResponse getSummary() {
        return organizationService.getSummary();
    }

    @GetMapping("/juniors")
    public List<UserResponse> getJuniors(Authentication authentication) {
        return organizationService.getJuniorsForUser(authentication.getName());
    }

    @PutMapping("/employees/{id}")
    public ResponseEntity<UserResponse> updateEmployeeOrg(
            @PathVariable Long id,
            @RequestBody UpdateUserOrgRequest request
    ) {
        return ResponseEntity.ok(organizationService.updateEmployeeOrg(id, request));
    }

    @PostMapping("/bootstrap-md")
    public ResponseEntity<UserResponse> claimInitialMdRole(Authentication authentication) {
        return ResponseEntity.ok(organizationService.claimInitialMdRole(authentication.getName()));
    }
}
