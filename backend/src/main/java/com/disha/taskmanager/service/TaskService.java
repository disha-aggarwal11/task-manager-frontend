package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.*;
import com.disha.taskmanager.entity.Organisation;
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

    public TaskService(TaskRepository repository, UserRepository userRepository,
                       TaskReminderRepository reminderRepository,
                       OrganizationService organizationService) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.reminderRepository = reminderRepository;
        this.organizationService = organizationService;
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private UserEntity getUser(String email) {
        if (email == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private Organisation requireOrg(UserEntity user) {
        if (user.getOrganisation() == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Your account is not linked to any organisation.");
        return user.getOrganisation();
    }

    // ── Personal task CRUD ────────────────────────────────────────────────────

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
        return repository.findByUser(getUser(userEmail)).stream().map(TaskResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse getById(Long id, String userEmail) {
        return TaskResponse.from(repository.findByIdAndUser(id, getUser(userEmail))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found.")));
    }

    @Transactional
    public TaskResponse updateTask(Long id, TaskRequest request, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity t = repository.findByIdAndUser(id, user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));
        t.setTitle(request.title().trim());
        t.setDescription(request.description().trim());
        boolean wasCompleted = t.isCompleted();
        boolean nextCompleted = request.resolveCompleted(wasCompleted);
        t.setCompleted(nextCompleted);
        if (request.dueDays() != null) {
            LocalDate base = request.dateGiven() != null ? request.dateGiven()
                    : (t.getDateGiven() != null ? t.getDateGiven() : LocalDate.now());
            t.setDateGiven(base);
            t.setDueDays(request.dueDays());
            t.setDueDate(base.plusDays(request.dueDays()));
        } else {
            t.setDueDate(request.dueDate());
        }
        t.setPriority(request.resolvePriority(t.getPriority()));
        if (request.progressDetails() != null) t.setProgressDetails(request.progressDetails().trim());
        if (request.audioUrl() != null) t.setAudioUrl(request.audioUrl().trim());
        if (request.reasonForDelay() != null) t.setReasonForDelay(request.reasonForDelay().trim());
        if (nextCompleted && !wasCompleted)
            t.setCompletedAt(request.completedAt() != null ? request.completedAt() : LocalDate.now());
        else if (!nextCompleted)
            t.setCompletedAt(null);
        return TaskResponse.from(repository.save(t));
    }

    @Transactional
    public void delete(Long id, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity t = repository.findByIdAndUser(id, user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));
        reminderRepository.deleteByTaskId(t.getId());
        repository.delete(t);
    }

    @Transactional(readOnly = true)
    public Page<TaskResponse> getTasks(int page, int size, String sortBy, String userEmail) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(sortBy));
        return repository.findByUser(getUser(userEmail), pageable).map(TaskResponse::from);
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(String userEmail) {
        UserEntity user = getUser(userEmail);
        long total = repository.countByUser(user);
        long completed = repository.countByUserAndCompleted(user, true);
        long pending = repository.countByUserAndCompleted(user, false);
        long overdue = repository.countByUserAndCompletedFalseAndDueDateBefore(user, LocalDate.now());
        List<TaskResponse> upcoming = repository
                .findByUserAndCompletedFalseAndDueDateIsNotNullOrderByDueDateAsc(user)
                .stream().map(TaskResponse::from).toList();
        return new DashboardResponse(total, completed, pending, overdue, upcoming);
    }

    // ── Enterprise assignment ─────────────────────────────────────────────────

    @Transactional
    public List<TaskResponse> assignTasks(AssignTaskRequest request, String assignerEmail) {
        UserEntity assigner = getUser(assignerEmail);
        Organisation org = requireOrg(assigner);
        boolean isExec = assigner.getRole() != null && assigner.getRole().isExecutive();
        String targetType = request.targetType() != null
                ? request.targetType().trim().toUpperCase() : "EMPLOYEES";

        List<UserEntity> recipients = resolveRecipients(
                targetType, request.departmentId(), request.employeeIds(), isExec, org.getId());
        if (recipients.isEmpty())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Please select at least one recipient.");

        LocalDate dateGiven = request.dateGiven() != null ? request.dateGiven() : LocalDate.now();
        Integer dueDays = request.dueDays();
        LocalDate dueDate = dueDays != null ? dateGiven.plusDays(dueDays) : null;
        String priority = TaskEntity.normalizePriority(request.priority());
        String description = (request.description() != null && !request.description().isBlank())
                ? request.description().trim() : request.title().trim();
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
            task.setAudioUrl(request.audioUrl() != null && !request.audioUrl().isBlank()
                    ? request.audioUrl().trim() : null);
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

    // ── Recipient resolution — org-scoped ────────────────────────────────────

    private List<UserEntity> resolveRecipients(String targetType, Long departmentId,
                                               List<Long> employeeIds, boolean isExec, Long orgId) {
        Map<Long, UserEntity> unique = new LinkedHashMap<>();
        switch (targetType) {
            case "ALL" -> {
                if (!isExec)
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                            "Only MD or Admin can assign tasks to all employees.");
                userRepository.findByOrganisationIdAndActiveIsTrueOrderByUsernameAsc(orgId)
                        .forEach(u -> unique.put(u.getId(), u));
            }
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

    // ── Progress / Complete / Remind ──────────────────────────────────────────

    @Transactional
    public TaskResponse updateProgress(Long id, UpdateProgressRequest request, String userEmail) {
        TaskEntity task = repository.findByIdAndUser(id, getUser(userEmail))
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
                ? request.completedAt() : LocalDate.now();
        boolean isDelayed = task.getDueDate() != null && completedDate.isAfter(task.getDueDate());
        String reason = request != null && request.reasonForDelay() != null
                ? request.reasonForDelay().trim() : "";
        if (isDelayed && reason.isEmpty())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Reason for delay is mandatory for overdue tasks.");
        task.setCompleted(true);
        task.setCompletedAt(completedDate);
        task.setReasonForDelay(reason.isEmpty() ? null : reason);
        if (request != null && request.progressDetails() != null && !request.progressDetails().isBlank())
            task.setProgressDetails(request.progressDetails().trim());
        return TaskResponse.from(repository.save(task));
    }

    @Transactional
    public TaskResponse sendReminder(Long taskId, String senderEmail, String message) {
        UserEntity sender = getUser(senderEmail);
        TaskEntity task = repository.findById(taskId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));
        boolean isExec = sender.getRole() != null && sender.getRole().isExecutive();
        boolean isAssigner = task.getAssignedBy() != null
                && sender.getId().equals(task.getAssignedBy().getId());
        if (!isExec && !isAssigner)
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only the assigner or MD/Admin can send a reminder.");

        // Tenant isolation: executives can only remind tasks within their own organisation
        boolean isAdmin = sender.getRole() == com.disha.taskmanager.entity.Role.ADMIN;
        if (!isAdmin && !isAssigner) {
            Long senderOrgId = sender.getOrganisation() != null ? sender.getOrganisation().getId() : null;
            Long taskOrgId = (task.getUser() != null && task.getUser().getOrganisation() != null)
                    ? task.getUser().getOrganisation().getId() : null;
            if (senderOrgId == null || !senderOrgId.equals(taskOrgId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "You can only send reminders for tasks in your own organisation.");
            }
        }

        UserEntity recipient = task.getAssignedTo() != null ? task.getAssignedTo() : task.getUser();
        if (recipient == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Task has no recipient.");
        String trimmedMessage = (message != null) ? message.trim() : "";
        if (trimmedMessage.length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Reminder message must be at most 500 characters.");
        }
        String text = !trimmedMessage.isEmpty() ? trimmedMessage
                : "Reminder from " + sender.getUsername() + ": Please update or complete \""
                + task.getTitle() + "\".";
        reminderRepository.save(new TaskReminder(task, sender, recipient, text));
        task.setReminderCount(task.getReminderCount() + 1);
        task.setLastRemindedAt(LocalDateTime.now());
        return TaskResponse.from(repository.save(task));
    }

    @Transactional(readOnly = true)
    public List<ReminderResponse> getMyReminders(String userEmail) {
        return reminderRepository.findByRecipientIdOrderBySentAtDesc(getUser(userEmail).getId())
                .stream().map(ReminderResponse::from).toList();
    }

    @Transactional
    public TaskResponse acknowledgeReminder(Long taskId, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity task = repository.findById(taskId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));
        UserEntity assignee = task.getAssignedTo() != null ? task.getAssignedTo() : task.getUser();
        if (assignee == null || !assignee.getId().equals(user.getId()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only the task assignee can acknowledge a reminder.");
        task.setLastRemindedAt(null);
        return TaskResponse.from(repository.save(task));
    }

    // ── MD/Supervisor views — org-scoped ──────────────────────────────────────

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksGivenByMe(String userEmail) {
        UserEntity user = getUser(userEmail);
        Organisation org = requireOrg(user);
        return repository.findByAssignedByIdAndOrgId(user.getId(), org.getId())
                .stream().map(TaskResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getJuniorsTasks(String userEmail) {
        UserEntity manager = getUser(userEmail);
        List<Long> juniorIds = organizationService.getJuniorsForUser(userEmail)
                .stream().map(UserResponse::id).toList();
        if (juniorIds.isEmpty()) return List.of();
        return repository.findJuniorsTasksExcludingAssigner(juniorIds, manager.getId())
                .stream().map(TaskResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getMdAssignedTasks(boolean completed, String userEmail) {
        UserEntity user = getUser(userEmail);
        if (user.getRole() == null || !user.getRole().isExecutive())
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "MD or Admin role required.");
        Organisation org = requireOrg(user);
        return repository.findMdAssignedByOrgId(org.getId(), completed)
                .stream().map(TaskResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getInterDeptTasks(boolean completed, String userEmail) {
        UserEntity user = getUser(userEmail);
        if (user.getRole() == null || !user.getRole().isExecutive())
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "MD or Admin role required.");
        Organisation org = requireOrg(user);
        return repository.findInterDeptByOrgId(org.getId(), completed)
                .stream().map(TaskResponse::from).toList();
    }

    // ── Employee dashboard endpoints ──────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<TaskResponse> getMyPendingAssignedTasks(String userEmail) {
        return repository.findByAssignedToIdAndCompletedFalseOrderByDueDateAscIdAsc(getUser(userEmail).getId())
                .stream().map(TaskResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getMyCompletedAssignedTasks(String userEmail) {
        return repository.findByAssignedToIdAndCompletedTrueOrderByCompletedAtDescIdDesc(getUser(userEmail).getId())
                .stream().map(TaskResponse::from).toList();
    }
}
