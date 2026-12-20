package com.disha.taskmanager.controller;

import com.disha.taskmanager.dto.DepartmentRequest;
import com.disha.taskmanager.dto.DepartmentResponse;
import com.disha.taskmanager.service.DepartmentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/departments")
public class DepartmentController {

    private final DepartmentService departmentService;

    public DepartmentController(DepartmentService departmentService) {
        this.departmentService = departmentService;
    }

    /**
     * Public: returns departments for a given org join-code.
     * Used on the signup page so employees can optionally pick their department.
     */
    @GetMapping("/public")
    public List<DepartmentResponse> getPublicDepartments(
            @RequestParam(required = false) String orgCode) {
        return departmentService.getPublicDepartments(orgCode);
    }

    @GetMapping
    public List<DepartmentResponse> getAllDepartments(Authentication auth) {
        return departmentService.getAllDepartments(email(auth));
    }

    @PostMapping
    public ResponseEntity<DepartmentResponse> createDepartment(
            @Valid @RequestBody DepartmentRequest request,
            Authentication auth) {
        return ResponseEntity.ok(departmentService.createDepartment(request, email(auth)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DepartmentResponse> updateDepartment(
            @PathVariable Long id,
            @Valid @RequestBody DepartmentRequest request,
            Authentication auth) {
        return ResponseEntity.ok(departmentService.updateDepartment(id, request, email(auth)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDepartment(@PathVariable Long id, Authentication auth) {
        departmentService.deleteDepartment(id, email(auth));
        return ResponseEntity.noContent().build();
    }

    private String email(Authentication auth) {
        if (auth == null || auth.getName() == null)
            throw new RuntimeException("Authentication required");
        return auth.getName();
    }
}
