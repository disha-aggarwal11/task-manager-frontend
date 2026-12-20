package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.*;
import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.TaskEntity;
import com.disha.taskmanager.entity.TaskReminder;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.TaskReminderRepository;
import com.disha.taskmanager.repository.TaskRepository;
import com.disha.taskmanager.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class TaskService {

    private final TaskRepository repository;
    private final UserRepository userRepository;
    private final TaskReminderRepository reminderRepository;
    private final OrganizationService organizationService;

    public TaskService(
            TaskRepository repository,
            UserRepository userRepository,
            TaskReminderRepository reminderRepository,
            OrganizationService organizationService
    ) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.reminderRepository = reminderRepository;
        this.organizationService = organizationService;
    }

    private UserEntity getUser(String userEmail) {
        if (userEmail == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    // ── Personal tasks (self-created) ─────────────────────────────────────────

    @Transactional
    public TaskResponse createTask(TaskRequest request, String userEmail) {
        UserEntity user = getUser(userEmail);

        TaskEntity task = new TaskEntity();
        task.setTitle(request.title().trim());
        task.setDescription(request.description().trim());
        LocalDate dateGiven = request.dateGiven() != null ? request.dateGiven() : LocalDate.now();
        task.setDateGiven(dateGiven);

        if (request.dueDays() != null) {
            task.setDueDays(request.dueDays());
            task.setDueDate(dateGiven.plusDays(request.dueDays()));
        } else {
            task.setDueDate(request.dueDate());
        }

        boolean completed = request.resolveCompleted(false);
        task.setCompleted(completed);
        task.setCompletedAt(completed ? (request.completedAt() != null ? request.completedAt() : LocalDate.now()) : null);
        task.setPriority(request.resolvePriority("MEDIUM"));
        task.setProgressDetails(request.progressDetails());
        task.setReasonForDelay(request.reasonForDelay());
        task.setAudioUrl(request.audioUrl());
        task.setInterDept(false);
        task.setUser(user);
        task.setAssignedTo(user);

        return TaskResponse.from(repository.save(task));
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getAllTasks(String userEmail) {
        UserEntity user = getUser(userEmail);
        return repository.findByUser(user)
                .stream()
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse getById(Long id, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity task = repository.findByIdAndUser(id, user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));
        return TaskResponse.from(task);
    }

    @Transactional
    public TaskResponse updateTask(Long id, TaskRequest request, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity existingTask = repository.findByIdAndUser(id, user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));

        existingTask.setTitle(request.title().trim());
        existingTask.setDescription(request.description().trim());
        boolean wasCompleted = existingTask.isCompleted();
        boolean nextCompleted = request.resolveCompleted(wasCompleted);
        existingTask.setCompleted(nextCompleted);

        if (request.dueDays() != null) {
            LocalDate baseDate = request.dateGiven() != null
                    ? request.dateGiven()
                    : (existingTask.getDateGiven() != null ? existingTask.getDateGiven() : LocalDate.now());
            existingTask.setDateGiven(baseDate);
            existingTask.setDueDays(request.dueDays());
            existingTask.setDueDate(baseDate.plusDays(request.dueDays()));
        } else {
            existingTask.setDueDate(request.dueDate());
        }

        existingTask.setPriority(request.resolvePriority(existingTask.getPriority()));

        if (request.progressDetails() != null) {
            existingTask.setProgressDetails(request.progressDetails().trim());
        }
        if (request.audioUrl() != null) {
            existingTask.setAudioUrl(request.audioUrl().trim());
        }
        if (request.reasonForDelay() != null) {
            existingTask.setReasonForDelay(request.reasonForDelay().trim());
        }

        if (nextCompleted && !wasCompleted) {
            existingTask.setCompletedAt(request.completedAt() != null ? request.completedAt() : LocalDate.now());
        } else if (!nextCompleted) {
            existingTask.setCompletedAt(null);
        }

        return TaskResponse.from(repository.save(existingTask));
    }

    @Transactional
    public void delete(Long id, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity existingTask = repository.findByIdAndUser(id, user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));
        reminderRepository.deleteByTaskId(existingTask.getId());
        repository.delete(existingTask);
    }

    @Transactional(readOnly = true)
    public Page<TaskResponse> getTasks(int page, int size, String sortBy, String userEmail) {
        UserEntity user = getUser(userEmail);
        Pageable pageable = PageRequest.of(page, size, Sort.by(sortBy));
        return repository.findByUser(user, pageable).map(TaskResponse::from);
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(String userEmail) {
        UserEntity user = getUser(userEmail);

        long totalTasks = repository.countByUser(user);
        long completedTasks = repository.countByUserAndCompleted(user, true);
        long pendingTasks = repository.countByUserAndCompleted(user, false);
        long overdueTasks = repository.countByUserAndCompletedFalseAndDueDateBefore(user, LocalDate.now());

        List<TaskResponse> upcomingTasks = repository
                .findByUserAndCompletedFalseAndDueDateIsNotNullOrderByDueDateAsc(user)
                .stream()
                .map(TaskResponse::from)
                .toList();

        return new DashboardResponse(totalTasks, completedTasks, pendingTasks, overdueTasks, upcomingTasks);
    }

    // ── Enterprise Task Assignment ─────────────────────────────────────────────

    @Transactional
    public List<TaskResponse> assignTasks(AssignTaskRequest request, String assignerEmail) {
        UserEntity assigner = getUser(assignerEmail);
        boolean isExec = assigner.getRole() != null && assigner.getRole().isExecutive();
        String targetType = request.targetType() != null ? request.targetType().trim().toUpperCase() : "EMPLOYEES";

        List<UserEntity> recipients = resolveRecipients(targetType, request.departmentId(), request.employeeIds(), isExec);
        if (recipients.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please select at least one recipient.");
        }

        LocalDate dateGiven = request.dateGiven() != null ? request.dateGiven() : LocalDate.now();
        Integer dueDays = request.dueDays();
        LocalDate dueDate = dueDays != null ? dateGiven.plusDays(dueDays) : null;
        String priority = TaskEntity.normalizePriority(request.priority());
        String description = (request.description() != null && !request.description().isBlank())
                ? request.description().trim()
                : request.title().trim();
        String batchId = UUID.randomUUID().toString();
        boolean interDept = !isExec;

        List<TaskEntity> toSave = new ArrayList<>();
        for (UserEntity recipient : recipients) {
            TaskEntity task = new TaskEntity();
            task.setTitle(request.title().trim());
            task.setDescription(description);
            task.setDateGiven(dateGiven);
            task.setDueDays(dueDays);
            task.setDueDate(dueDate);
            task.setPriority(priority);
            task.setCompleted(false);
            task.setAudioUrl(request.audioUrl() != null && !request.audioUrl().isBlank() ? request.audioUrl().trim() : null);
            task.setAssignmentBatchId(batchId);
            task.setInterDept(interDept);
            task.setReminderCount(0);
            task.setAssignedBy(assigner);
            task.setAssignedTo(recipient);
            task.setUser(recipient);
            toSave.add(task);
        }

        return repository.saveAll(toSave).stream().map(TaskResponse::from).toList();
    }

    private List<UserEntity> resolveRecipients(
            String targetType,
            Long departmentId,
            List<Long> employeeIds,
            boolean isExec
    ) {
        Map<Long, UserEntity> unique = new LinkedHashMap<>();

        switch (targetType) {
            case "ALL" -> {
                if (!isExec) {
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only MD or Admin can assign tasks to all employees.");
                }
                userRepository.findAllByOrderByUsernameAsc().stream()
                        .filter(UserEntity::isActiveAccount)
                        .forEach(u -> unique.put(u.getId(), u));
            }
            case "DEPARTMENT" -> {
                if (departmentId == null) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Department selection is required.");
                }
                userRepository.findByDepartmentIdOrderByUsernameAsc(departmentId).stream()
                        .filter(UserEntity::isActiveAccount)
                        .forEach(u -> unique.put(u.getId(), u));
            }
            case "EMPLOYEES" -> {
                if (employeeIds == null || employeeIds.isEmpty()) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please select at least one employee.");
                }
                for (UserEntity u : userRepository.findAllById(employeeIds)) {
                    if (u.isActiveAccount()) {
                        unique.put(u.getId(), u);
                    }
                }
            }
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid targetType. Use ALL, DEPARTMENT, or EMPLOYEES.");
        }

        return new ArrayList<>(unique.values());
    }

    // ── Progress / Complete / Remind ──────────────────────────────────────────

    @Transactional
    public TaskResponse updateProgress(Long id, UpdateProgressRequest request, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity task = repository.findByIdAndUser(id, user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));
        task.setProgressDetails(request.progressDetails().trim());
        return TaskResponse.from(repository.save(task));
    }

    @Transactional
    public TaskResponse completeTask(Long id, CompleteTaskRequest request, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity task = repository.findByIdAndUser(id, user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));

        LocalDate completedDate = (request != null && request.completedAt() != null)
                ? request.completedAt()
                : LocalDate.now();

        boolean isDelayed = task.getDueDate() != null && completedDate.isAfter(task.getDueDate());
        String reason = request != null && request.reasonForDelay() != null
                ? request.reasonForDelay().trim()
                : "";

        if (isDelayed && reason.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Reason for delay is mandatory for overdue tasks.");
        }

        task.setCompleted(true);
        task.setCompletedAt(completedDate);
        task.setReasonForDelay(reason.isEmpty() ? null : reason);
        if (request != null && request.progressDetails() != null && !request.progressDetails().isBlank()) {
            task.setProgressDetails(request.progressDetails().trim());
        }

        return TaskResponse.from(repository.save(task));
    }

    @Transactional
    public TaskResponse sendReminder(Long taskId, String senderEmail, String message) {
        UserEntity sender = getUser(senderEmail);
        TaskEntity task = repository.findById(taskId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));

        boolean isExec = sender.getRole() != null && sender.getRole().isExecutive();
        boolean isAssigner = task.getAssignedBy() != null && sender.getId().equals(task.getAssignedBy().getId());
        if (!isExec && !isAssigner) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the assigner or MD/Admin can send a reminder.");
        }

        UserEntity recipient = task.getAssignedTo() != null ? task.getAssignedTo() : task.getUser();
        if (recipient == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Task has no recipient.");
        }

        String text = (message != null && !message.isBlank())
                ? message.trim()
                : "Reminder from " + sender.getUsername() + ": Please update or complete \"" + task.getTitle() + "\".";

        reminderRepository.save(new TaskReminder(task, sender, recipient, text));
        task.setReminderCount(task.getReminderCount() + 1);
        task.setLastRemindedAt(LocalDateTime.now());
        return TaskResponse.from(repository.save(task));
    }

    @Transactional(readOnly = true)
    public List<ReminderResponse> getMyReminders(String userEmail) {
        UserEntity user = getUser(userEmail);
        return reminderRepository.findByRecipientIdOrderBySentAtDesc(user.getId())
                .stream()
                .map(ReminderResponse::from)
                .toList();
    }

    // ── MD / Supervisor views ─────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksGivenByMe(String userEmail) {
        UserEntity user = getUser(userEmail);
        return repository.findByAssignedByIdOrderByDateGivenDescIdDesc(user.getId())
                .stream()
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getJuniorsTasks(String userEmail) {
        UserEntity manager = getUser(userEmail);
        List<Long> juniorIds = organizationService.getJuniorsForUser(userEmail)
                .stream()
                .map(UserResponse::id)
                .toList();

        if (juniorIds.isEmpty()) {
            return List.of();
        }

        return repository.findJuniorsTasksExcludingAssigner(juniorIds, manager.getId())
                .stream()
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getMdAssignedTasks(boolean completed, String userEmail) {
        UserEntity user = getUser(userEmail);
        if (user.getRole() == null || !user.getRole().isExecutive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "MD or Admin role required.");
        }
        return repository
                .findByInterDeptFalseAndAssignedByIsNotNullAndCompletedOrderByCompletedAtDescIdDesc(completed)
                .stream()
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getInterDeptTasks(boolean completed, String userEmail) {
        UserEntity user = getUser(userEmail);
        if (user.getRole() == null || !user.getRole().isExecutive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "MD or Admin role required.");
        }
        return repository.findByInterDeptTrueAndCompletedOrderByCompletedAtDescIdDesc(completed)
                .stream()
                .map(TaskResponse::from)
                .toList();
    }

    // ── Employee Dashboard endpoints ──────────────────────────────────────────

    /** Pending tasks assigned TO the current employee, nearest due date first. */
    @Transactional(readOnly = true)
    public List<TaskResponse> getMyPendingAssignedTasks(String userEmail) {
        UserEntity user = getUser(userEmail);
        return repository
                .findByAssignedToIdAndCompletedFalseOrderByDueDateAscIdAsc(user.getId())
                .stream()
                .map(TaskResponse::from)
                .toList();
    }

    /** Completed tasks assigned TO the current employee, most recently completed first. */
    @Transactional(readOnly = true)
    public List<TaskResponse> getMyCompletedAssignedTasks(String userEmail) {
        UserEntity user = getUser(userEmail);
        return repository
                .findByAssignedToIdAndCompletedTrueOrderByCompletedAtDescIdDesc(user.getId())
                .stream()
                .map(TaskResponse::from)
                .toList();
    }

    /**
     * Acknowledge a reminder: the assignee confirms they have seen the reminder.
     * We record acknowledgement by updating the task's lastRemindedAt to null
     * (clears the "unread reminder" indicator) and return the current task state.
     */
    @Transactional
    public TaskResponse acknowledgeReminder(Long taskId, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity task = repository.findById(taskId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));

        UserEntity assignee = task.getAssignedTo() != null ? task.getAssignedTo() : task.getUser();
        if (assignee == null || !assignee.getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the task assignee can acknowledge a reminder.");
        }

        // Clear the pending-reminder indicator so the assigner's dashboard shows "acknowledged"
        task.setLastRemindedAt(null);
        return TaskResponse.from(repository.save(task));
    }
}
