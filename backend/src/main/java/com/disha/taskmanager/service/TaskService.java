package com.disha.taskmanager.service;

import com.disha.taskmanager.entity.TaskEntity;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.TaskRepository;
import com.disha.taskmanager.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.data.domain.*;
import com.disha.taskmanager.dto.TaskRequest;
import com.disha.taskmanager.dto.TaskResponse;
import com.disha.taskmanager.dto.DashboardResponse;

import java.time.LocalDate;
import java.util.List;

@Service
public class TaskService {

    private final TaskRepository repository;
    private final UserRepository userRepository;

    public TaskService(TaskRepository repository, UserRepository userRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
    }

    private UserEntity getUser(String userEmail) {
        if (userEmail == null) {
            throw new RuntimeException("User email is required");
        }
        return userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    public TaskResponse createTask(TaskRequest request, String userEmail) {
        UserEntity user = getUser(userEmail);

        TaskEntity task = new TaskEntity();
        task.setTitle(request.title().trim());
        task.setDescription(request.description().trim());
        task.setCompleted(request.resolveCompleted(false));
        task.setDueDate(request.dueDate());
        task.setPriority(request.resolvePriority("MEDIUM"));
        task.setUser(user);

        TaskEntity savedTask = repository.save(task);

        return toTaskResponse(savedTask);
    }

    public List<TaskResponse> getAllTasks(String userEmail) {
        UserEntity user = getUser(userEmail);
        List<TaskEntity> tasks = repository.findByUser(user);

        return tasks.stream()
                .map(this::toTaskResponse)
                .toList();
    }

    public TaskResponse getById(Long id, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity task = repository.findByIdAndUser(id, user)
                .orElseThrow(() -> new RuntimeException("Task not found."));

        return toTaskResponse(task);
    }

    public TaskResponse updateTask(Long id, TaskRequest request, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity existingTask = repository.findByIdAndUser(id, user)
                .orElseThrow(() -> new RuntimeException("Task not found."));

        existingTask.setTitle(request.title().trim());
        existingTask.setDescription(request.description().trim());
        existingTask.setCompleted(request.resolveCompleted(existingTask.isCompleted()));
        existingTask.setDueDate(request.dueDate());
        existingTask.setPriority(request.resolvePriority(existingTask.getPriority()));

        TaskEntity updatedTask = repository.save(existingTask);

        return toTaskResponse(updatedTask);
    }

    public void delete(Long id, String userEmail) {
        UserEntity user = getUser(userEmail);
        TaskEntity existingTask = repository.findByIdAndUser(id, user)
                .orElseThrow(() -> new RuntimeException("Task not found."));
        repository.delete(existingTask);
    }

    public Page<TaskResponse> getTasks(int page, int size, String sortBy, String userEmail) {
        UserEntity user = getUser(userEmail);
        Pageable pageable = PageRequest.of(page, size, Sort.by(sortBy));

        Page<TaskEntity> pageResult = repository.findByUser(user, pageable);

        return pageResult.map(this::toTaskResponse);
    }

    public DashboardResponse getDashboard(String userEmail) {
        UserEntity user = getUser(userEmail);

        long totalTasks = repository.countByUser(user);
        long completedTasks = repository.countByUserAndCompleted(user, true);
        long pendingTasks = repository.countByUserAndCompleted(user, false);
        long overdueTasks = repository.countByUserAndCompletedFalseAndDueDateBefore(user, LocalDate.now());

        List<TaskResponse> upcomingTasks = repository.findByUserAndCompletedFalseAndDueDateIsNotNullOrderByDueDateAsc(user)
                .stream()
                .map(this::toTaskResponse)
                .toList();

        return new DashboardResponse(
                totalTasks,
                completedTasks,
                pendingTasks,
                overdueTasks,
                upcomingTasks
        );
    }

    private TaskResponse toTaskResponse(TaskEntity task) {
        boolean completed = task.isCompleted();
        return new TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                completed,
                task.getDueDate(),
                task.getPriority(),
                completed ? "COMPLETED" : "PENDING"
        );
    }
}
