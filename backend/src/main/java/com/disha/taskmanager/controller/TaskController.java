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

    // ── Personal task CRUD ────────────────────────────────────────────────────

    @PostMapping
    public TaskResponse createTask(
            @Valid @RequestBody TaskRequest request,
            Authentication authentication) {
        return service.createTask(request, requireEmail(authentication));
    }

    @GetMapping("/all")
    public List<TaskResponse> getAllTasks(Authentication authentication) {
        return service.getAllTasks(requireEmail(authentication));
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

    @DeleteMapping("/{id}")
    public void deleteTask(@PathVariable Long id, Authentication authentication) {
        service.delete(id, requireEmail(authentication));
    }

    private static final int MAX_PAGE_SIZE = 100;
    private static final java.util.Set<String> ALLOWED_SORT_FIELDS = java.util.Set.of(
            "id", "title", "dueDate", "dateGiven", "completed", "completedAt", "priority"
    );

    @GetMapping
    public Page<TaskResponse> getTasks(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            Authentication authentication) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(MAX_PAGE_SIZE, Math.max(1, size));
        String safeSort = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "id";
        return service.getTasks(safePage, safeSize, safeSort, requireEmail(authentication));
    }

    // ── Progress / Complete / Remind ──────────────────────────────────────────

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
            @Valid @RequestBody(required = false) CompleteTaskRequest request,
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

    /** Employee acknowledges they have seen a reminder sent to them. */
    @PostMapping("/{id}/acknowledge")
    public TaskResponse acknowledgeReminder(
            @PathVariable Long id,
            Authentication authentication) {
        return service.acknowledgeReminder(id, requireEmail(authentication));
    }

    @GetMapping("/reminders/me")
    public List<ReminderResponse> getMyReminders(Authentication authentication) {
        return service.getMyReminders(requireEmail(authentication));
    }

    // ── Enterprise assignment ─────────────────────────────────────────────────

    @PostMapping("/assign")
    public List<TaskResponse> assignTasks(
            @Valid @RequestBody AssignTaskRequest request,
            Authentication authentication) {
        return service.assignTasks(request, requireEmail(authentication));
    }

    // ── MD / Supervisor views ─────────────────────────────────────────────────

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

    // ── Employee Dashboard endpoints ──────────────────────────────────────────

    /** Pending tasks assigned to the current employee (nearest due date first). */
    @GetMapping("/employee/pending")
    public List<TaskResponse> getEmployeePendingTasks(Authentication authentication) {
        return service.getMyPendingAssignedTasks(requireEmail(authentication));
    }

    /** Completed tasks received by the current employee (most recently completed first). */
    @GetMapping("/employee/completed")
    public List<TaskResponse> getEmployeeCompletedTasks(Authentication authentication) {
        return service.getMyCompletedAssignedTasks(requireEmail(authentication));
    }

    /** Tasks the current employee assigned to others — alias for /given-by-me. */
    @GetMapping("/employee/assigned-by-me")
    public List<TaskResponse> getEmployeeTasksAssignedByMe(Authentication authentication) {
        return service.getTasksGivenByMe(requireEmail(authentication));
    }

    /** Juniors' tasks — alias for /juniors. */
    @GetMapping("/employee/juniors")
    public List<TaskResponse> getEmployeeJuniorsTasks(Authentication authentication) {
        return service.getJuniorsTasks(requireEmail(authentication));
    }

    // ── Helper ────────────────────────────────────────────────────────────────

    private String requireEmail(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("Authentication required");
        }
        return authentication.getName();
    }
}
