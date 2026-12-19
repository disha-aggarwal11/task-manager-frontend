package com.disha.taskmanager.controller;

import com.disha.taskmanager.dto.*;
import com.disha.taskmanager.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/tasks")
public class TaskController {

    private final TaskService service;

    public TaskController(TaskService service) {
        this.service = service;
    }

    @PostMapping
    public TaskResponse createTask(
            @Valid @RequestBody TaskRequest request,
            Authentication authentication) {
        return service.createTask(request, requireEmail(authentication));
    }

    @PostMapping("/assign")
    public List<TaskResponse> assignTasks(
            @Valid @RequestBody AssignTaskRequest request,
            Authentication authentication) {
        return service.assignTasks(request, requireEmail(authentication));
    }

    @GetMapping("/all")
    public List<TaskResponse> getAllTasks(Authentication authentication) {
        return service.getAllTasks(requireEmail(authentication));
    }

    @GetMapping("/given-by-me")
    public List<TaskResponse> getTasksGivenByMe(Authentication authentication) {
        return service.getTasksGivenByMe(requireEmail(authentication));
    }

    @GetMapping("/juniors")
    public List<TaskResponse> getJuniorsTasks(Authentication authentication) {
        return service.getJuniorsTasks(requireEmail(authentication));
    }

    @GetMapping("/md/assigned")
    public List<TaskResponse> getMdAssignedTasks(
            @RequestParam(defaultValue = "false") boolean completed,
            Authentication authentication) {
        return service.getMdAssignedTasks(completed, requireEmail(authentication));
    }

    @GetMapping("/md/inter-dept")
    public List<TaskResponse> getInterDeptTasks(
            @RequestParam(defaultValue = "false") boolean completed,
            Authentication authentication) {
        return service.getInterDeptTasks(completed, requireEmail(authentication));
    }

    @GetMapping("/reminders/me")
    public List<ReminderResponse> getMyReminders(Authentication authentication) {
        return service.getMyReminders(requireEmail(authentication));
    }

    @GetMapping("/{id}")
    public TaskResponse getById(@PathVariable Long id, Authentication authentication) {
        return service.getById(id, requireEmail(authentication));
    }

    @PatchMapping("/{id}")
    public TaskResponse updateTask(
            @PathVariable Long id,
            @Valid @RequestBody TaskRequest request,
            Authentication authentication) {
        return service.updateTask(id, request, requireEmail(authentication));
    }

    @PutMapping("/{id}")
    public TaskResponse replaceTask(
            @PathVariable Long id,
            @Valid @RequestBody TaskRequest request,
            Authentication authentication) {
        return service.updateTask(id, request, requireEmail(authentication));
    }

    @PatchMapping("/{id}/progress")
    public TaskResponse updateProgress(
            @PathVariable Long id,
            @Valid @RequestBody UpdateProgressRequest request,
            Authentication authentication) {
        return service.updateProgress(id, request, requireEmail(authentication));
    }

    @PostMapping("/{id}/complete")
    public TaskResponse completeTask(
            @PathVariable Long id,
            @RequestBody(required = false) CompleteTaskRequest request,
            Authentication authentication) {
        return service.completeTask(id, request, requireEmail(authentication));
    }

    @PostMapping("/{id}/remind")
    public TaskResponse sendReminder(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body,
            Authentication authentication) {
        String message = body != null ? body.get("message") : null;
        return service.sendReminder(id, requireEmail(authentication), message);
    }

    @DeleteMapping("/{id}")
    public void deleteTask(@PathVariable Long id, Authentication authentication) {
        service.delete(id, requireEmail(authentication));
    }

    @GetMapping
    public Page<TaskResponse> getTasks(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            Authentication authentication) {
        return service.getTasks(page, size, sortBy, requireEmail(authentication));
    }

    private String requireEmail(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("Authentication required");
        }
        return authentication.getName();
    }
}
