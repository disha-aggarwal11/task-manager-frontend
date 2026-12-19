package com.disha.taskmanager.controller;

import com.disha.taskmanager.service.TaskService;
import org.springframework.data.domain.Page;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import com.disha.taskmanager.dto.TaskRequest;
import com.disha.taskmanager.dto.TaskResponse;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/tasks")
public class TaskController {

    private final TaskService service;

    public TaskController(TaskService service){
        this.service=service;
    }

    @PostMapping
    public TaskResponse createTask(
            @Valid @RequestBody TaskRequest request,
            Authentication authentication) {

        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("Authentication required");
        }
        String userEmail = authentication.getName();
        return service.createTask(request, userEmail);
    }

    @GetMapping("/all")
    public List<TaskResponse> getAllTasks(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("Authentication required");
        }
        String userEmail = authentication.getName();
        return service.getAllTasks(userEmail);
    }

    @GetMapping("/{id}")
    public TaskResponse getById(@PathVariable Long id, Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("Authentication required");
        }
        String userEmail = authentication.getName();
        return service.getById(id, userEmail);
    }

    @PatchMapping("/{id}")
    public TaskResponse updateTask(
            @PathVariable Long id,
            @Valid @RequestBody TaskRequest request,
            Authentication authentication) {

        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("Authentication required");
        }
        String userEmail = authentication.getName();
        return service.updateTask(id, request, userEmail);
    }

    @PutMapping("/{id}")
    public TaskResponse replaceTask(
            @PathVariable Long id,
            @Valid @RequestBody TaskRequest request,
            Authentication authentication) {

        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("Authentication required");
        }
        String userEmail = authentication.getName();
        return service.updateTask(id, request, userEmail);
    }

    @DeleteMapping("/{id}")
    public void deleteTask(@PathVariable Long id, Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("Authentication required");
        }
        String userEmail = authentication.getName();
        service.delete(id, userEmail);
    }

    @GetMapping
    public Page<TaskResponse> getTasks(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            Authentication authentication) {

        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("Authentication required");
        }
        String userEmail = authentication.getName();
        return service.getTasks(page, size, sortBy, userEmail);
    }
}

