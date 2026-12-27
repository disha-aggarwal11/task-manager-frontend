package com.disha.taskmanager.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "tasks",
        indexes = {
                @Index(name = "idx_title", columnList = "title"),
                @Index(name = "idx_tasks_user", columnList = "user_id"),
                @Index(name = "idx_tasks_user_completed_due", columnList = "user_id, completed, due_date"),
                @Index(name = "idx_tasks_assigned_by", columnList = "assigned_by_id"),
                @Index(name = "idx_tasks_assigned_to", columnList = "assigned_to_id"),
                @Index(name = "idx_tasks_assigned_to_completed_due", columnList = "assigned_to_id, completed, due_date"),
                @Index(name = "idx_tasks_due_date", columnList = "due_date"),
                @Index(name = "idx_tasks_completed", columnList = "completed"),
                @Index(name = "idx_tasks_completed_at", columnList = "completed_at"),
                @Index(name = "idx_tasks_inter_dept", columnList = "inter_dept"),
                @Index(name = "idx_tasks_batch", columnList = "assignment_batch_id"),
                @Index(name = "idx_tasks_audio_url", columnList = "audio_url")
        }
)
public class TaskEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 500)
    private String title;

    @Column(length = 4000)
    private String description;

    private boolean completed;

    @Column(name = "date_given")
    private LocalDate dateGiven;

    @Column(name = "due_days")
    private Integer dueDays;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(length = 20)
    private String priority = "MEDIUM";

    @Column(name = "progress_details", length = 2000)
    private String progressDetails;

    @Column(name = "completed_at")
    private LocalDate completedAt;

    @Column(name = "reason_for_delay", length = 1000)
    private String reasonForDelay;

    @Column(name = "audio_url", length = 500)
    private String audioUrl;

    @Column(name = "assignment_batch_id", length = 64)
    private String assignmentBatchId;

    @Column(name = "inter_dept")
    private Boolean interDept = false;

    @Column(name = "reminder_count")
    private Integer reminderCount = 0;

    @Column(name = "last_reminded_at")
    private LocalDateTime lastRemindedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private UserEntity user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_by_id")
    private UserEntity assignedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_to_id")
    private UserEntity assignedTo;

    @PrePersist
    protected void onCreate() {
        if (this.dateGiven == null) {
            this.dateGiven = LocalDate.now();
        }
        if (this.priority == null || this.priority.isBlank()) {
            this.priority = "MEDIUM";
        }
        if (this.interDept == null) {
            this.interDept = false;
        }
        if (this.reminderCount == null) {
            this.reminderCount = 0;
        }
        if (this.assignedTo == null && this.user != null) {
            this.assignedTo = this.user;
        }
        if (this.user == null && this.assignedTo != null) {
            this.user = this.assignedTo;
        }
    }

    public TaskEntity() {
    }

    public TaskEntity(Long id, String title, String description, boolean completed) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.completed = completed;
        this.priority = "MEDIUM";
        this.interDept = false;
        this.reminderCount = 0;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public boolean isCompleted() {
        return completed;
    }

    public void setCompleted(boolean completed) {
        this.completed = completed;
    }

    public LocalDate getDateGiven() {
        return dateGiven;
    }

    public void setDateGiven(LocalDate dateGiven) {
        this.dateGiven = dateGiven;
    }

    public Integer getDueDays() {
        return dueDays;
    }

    public void setDueDays(Integer dueDays) {
        this.dueDays = dueDays;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public String getPriority() {
        return (priority == null || priority.isBlank()) ? "MEDIUM" : priority;
    }

    public void setPriority(String priority) {
        this.priority = normalizePriority(priority);
    }

    public static String normalizePriority(String raw) {
        if (raw == null || raw.isBlank()) {
            return "MEDIUM";
        }
        String normalized = raw.trim().toUpperCase().replace(' ', '_').replace('-', '_');
        return switch (normalized) {
            case "VERY_HIGH", "HIGH", "MEDIUM", "LOW" -> normalized;
            default -> "MEDIUM";
        };
    }

    public String getProgressDetails() {
        return progressDetails;
    }

    public void setProgressDetails(String progressDetails) {
        this.progressDetails = progressDetails;
    }

    public LocalDate getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDate completedAt) {
        this.completedAt = completedAt;
    }

    public String getReasonForDelay() {
        return reasonForDelay;
    }

    public void setReasonForDelay(String reasonForDelay) {
        this.reasonForDelay = reasonForDelay;
    }

    public String getAudioUrl() {
        return audioUrl;
    }

    public void setAudioUrl(String audioUrl) {
        this.audioUrl = audioUrl;
    }

    public String getAssignmentBatchId() {
        return assignmentBatchId;
    }

    public void setAssignmentBatchId(String assignmentBatchId) {
        this.assignmentBatchId = assignmentBatchId;
    }

    public Boolean getInterDept() {
        return interDept != null && interDept;
    }

    public void setInterDept(Boolean interDept) {
        this.interDept = interDept != null && interDept;
    }

    public Integer getReminderCount() {
        return reminderCount == null ? 0 : reminderCount;
    }

    public void setReminderCount(Integer reminderCount) {
        this.reminderCount = reminderCount == null ? 0 : reminderCount;
    }

    public LocalDateTime getLastRemindedAt() {
        return lastRemindedAt;
    }

    public void setLastRemindedAt(LocalDateTime lastRemindedAt) {
        this.lastRemindedAt = lastRemindedAt;
    }

    public UserEntity getUser() {
        return user;
    }

    public void setUser(UserEntity user) {
        this.user = user;
    }

    public UserEntity getAssignedBy() {
        return assignedBy;
    }

    public void setAssignedBy(UserEntity assignedBy) {
        this.assignedBy = assignedBy;
    }

    public UserEntity getAssignedTo() {
        return assignedTo;
    }

    public void setAssignedTo(UserEntity assignedTo) {
        this.assignedTo = assignedTo;
    }
}
