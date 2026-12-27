package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.*;
import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.TaskEntity;
import com.disha.taskmanager.entity.TaskReminder;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.TaskReminderRepository;
import com.disha.taskmanager.repository.TaskRepository;
import com.disha.taskmanager.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    private static final String USER_EMAIL = "disha@example.com";

    @Mock
    private TaskRepository repository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private TaskReminderRepository reminderRepository;

    @Mock
    private OrganizationService organizationService;

    @InjectMocks
    private TaskService taskService;

    private UserEntity user;

    @BeforeEach
    void setUp() {
        user = new UserEntity();
        user.setId(1L);
        user.setUsername("Disha");
        user.setEmail(USER_EMAIL);
        user.setRole(Role.EMPLOYEE);
    }

    @Test
    void createTaskShouldSaveTaskSuccessfully() {
        TaskRequest request = new TaskRequest("Learn Spring", "Finish Mockito", false);

        TaskEntity savedTask = new TaskEntity();
        savedTask.setId(1L);
        savedTask.setTitle("Learn Spring");
        savedTask.setDescription("Finish Mockito");
        savedTask.setCompleted(false);
        savedTask.setPriority("MEDIUM");
        savedTask.setUser(user);

        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.save(any(TaskEntity.class))).thenReturn(savedTask);

        TaskResponse response = taskService.createTask(request, USER_EMAIL);

        assertEquals(1L, response.id());
        assertEquals("Learn Spring", response.title());
        assertEquals("Finish Mockito", response.description());
        assertFalse(response.completed());
        assertEquals("MEDIUM", response.priority());
        assertEquals("PENDING", response.status());
        verify(repository).save(any(TaskEntity.class));
    }

    @Test
    void getAllTasksShouldReturnTaskList() {
        TaskEntity task1 = new TaskEntity(1L, "Task 1", "Desc 1", false);
        TaskEntity task2 = new TaskEntity(2L, "Task 2", "Desc 2", true);

        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByUser(user)).thenReturn(List.of(task1, task2));

        List<TaskResponse> result = taskService.getAllTasks(USER_EMAIL);

        assertEquals(2, result.size());
        assertEquals("Task 1", result.get(0).title());
        assertEquals("Task 2", result.get(1).title());
        verify(repository).findByUser(user);
    }

    @Test
    void getAllTasksShouldReturnEmptyList() {
        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByUser(user)).thenReturn(List.of());

        List<TaskResponse> result = taskService.getAllTasks(USER_EMAIL);
        assertTrue(result.isEmpty());
    }

    @Test
    void getTaskByIdShouldReturnTask() {
        TaskEntity task = new TaskEntity(1L, "Learn Spring", "Practice Mockito", false);

        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByIdAndUser(1L, user)).thenReturn(Optional.of(task));

        TaskResponse response = taskService.getById(1L, USER_EMAIL);
        assertEquals(1L, response.id());
        assertEquals("Learn Spring", response.title());
    }

    @Test
    void getTaskByIdShouldThrowExceptionWhenTaskNotFound() {
        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByIdAndUser(1L, user)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> taskService.getById(1L, USER_EMAIL)
        );
        assertEquals(404, exception.getStatusCode().value());
    }

    @Test
    void updateTaskShouldUpdateSuccessfully() {
        TaskEntity existingTask = new TaskEntity(1L, "Old", "Old Desc", false);
        TaskRequest request = new TaskRequest("New", "New Desc", true, null, "HIGH", "COMPLETED");

        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByIdAndUser(1L, user)).thenReturn(Optional.of(existingTask));
        when(repository.save(any(TaskEntity.class))).thenReturn(existingTask);

        TaskResponse response = taskService.updateTask(1L, request, USER_EMAIL);

        assertEquals("New", response.title());
        assertTrue(response.completed());
        assertEquals("HIGH", response.priority());
        assertEquals("COMPLETED", response.status());
    }

    @Test
    void deleteShouldDeleteTaskAndReminders() {
        TaskEntity existingTask = new TaskEntity(1L, "Task", "Desc", false);

        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByIdAndUser(1L, user)).thenReturn(Optional.of(existingTask));

        taskService.delete(1L, USER_EMAIL);

        verify(reminderRepository).deleteByTaskId(1L);
        verify(repository).delete(existingTask);
    }

    @Test
    void getTasksShouldReturnPagedTasks() {
        TaskEntity task = new TaskEntity(1L, "Spring", "Pagination", false);
        Page<TaskEntity> page = new PageImpl<>(List.of(task));

        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByUser(eq(user), any(Pageable.class))).thenReturn(page);

        Page<TaskResponse> result = taskService.getTasks(0, 10, "title", USER_EMAIL);
        assertEquals(1, result.getTotalElements());
        assertEquals("Spring", result.getContent().get(0).title());
    }

    @Test
    void assignTasksShouldComputeDueDateAndMarkMdTasksNotInterDept() {
        com.disha.taskmanager.entity.Organisation org = new com.disha.taskmanager.entity.Organisation("Acme", "ACME-1");
        org.setId(1L);
        UserEntity md = new UserEntity(10L, "MD", "md@company.com", "pw");
        md.setRole(Role.MD);
        md.setOrganisation(org);
        UserEntity emp = new UserEntity(20L, "Ravi", "ravi@company.com", "pw");
        emp.setRole(Role.EMPLOYEE);
        emp.setOrganisation(org);

        when(userRepository.findByEmail("md@company.com")).thenReturn(Optional.of(md));
        when(userRepository.findByOrganisationIdAndActiveIsTrueOrderByUsernameAsc(1L)).thenReturn(List.of(emp));
        when(repository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        LocalDate today = LocalDate.of(2026, 12, 19);
        AssignTaskRequest req = new AssignTaskRequest(
                "Prepare Q4 Deck", "Full financials", today, 5, "VERY_HIGH", "/files/audio/a.webm", "ALL", null, null
        );

        List<TaskResponse> assigned = taskService.assignTasks(req, "md@company.com");
        assertEquals(1, assigned.size());
        assertEquals(today.plusDays(5), assigned.get(0).dueDate());
        assertEquals("VERY_HIGH", assigned.get(0).priority());
        assertFalse(assigned.get(0).interDept());
        assertEquals("/files/audio/a.webm", assigned.get(0).audioUrl());
    }

    @Test
    void assignTasksShouldForbidEmployeeFromAssigningToAll() {
        com.disha.taskmanager.entity.Organisation org = new com.disha.taskmanager.entity.Organisation("Acme", "ACME-1");
        org.setId(1L);
        user.setOrganisation(org);
        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));

        AssignTaskRequest req = new AssignTaskRequest(
                "Task", "Desc", null, 3, "HIGH", null, "ALL", null, null
        );

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> taskService.assignTasks(req, USER_EMAIL)
        );
        assertEquals(403, ex.getStatusCode().value());
    }

    @Test
    void completeTaskShouldRequireReasonWhenOverdue() {
        TaskEntity overdueTask = new TaskEntity(5L, "Late Report", "Submit", false);
        overdueTask.setDueDate(LocalDate.now().minusDays(3));
        overdueTask.setUser(user);

        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByIdAndUser(5L, user)).thenReturn(Optional.of(overdueTask));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> taskService.completeTask(5L, new CompleteTaskRequest(LocalDate.now(), "", null), USER_EMAIL)
        );
        assertEquals(400, ex.getStatusCode().value());
        assertTrue(ex.getReason().toLowerCase().contains("delay"));
    }

    @Test
    void completeTaskShouldComputeExtraDaysWhenDelayReasonProvided() {
        TaskEntity overdueTask = new TaskEntity(5L, "Late Report", "Submit", false);
        overdueTask.setDueDate(LocalDate.now().minusDays(3));
        overdueTask.setUser(user);

        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByIdAndUser(5L, user)).thenReturn(Optional.of(overdueTask));
        when(repository.save(any(TaskEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        TaskResponse res = taskService.completeTask(
                5L,
                new CompleteTaskRequest(LocalDate.now(), "Vendor delayed data", "Done now"),
                USER_EMAIL
        );

        assertTrue(res.completed());
        assertEquals(3L, res.extraDaysTaken());
        assertEquals("Vendor delayed data", res.reasonForDelay());
    }

    @Test
    void sendReminderShouldIncrementCountAndPersistReminder() {
        UserEntity md = new UserEntity(10L, "MD", "md@company.com", "pw");
        md.setRole(Role.MD);
        TaskEntity task = new TaskEntity(7L, "Audit", "Check ledgers", false);
        task.setAssignedBy(md);
        task.setAssignedTo(user);
        task.setUser(user);

        when(userRepository.findByEmail("md@company.com")).thenReturn(Optional.of(md));
        when(repository.findById(7L)).thenReturn(Optional.of(task));
        when(repository.save(any(TaskEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        TaskResponse res = taskService.sendReminder(7L, "md@company.com", "Please finish today");

        assertEquals(1, res.reminderCount());
        assertNotNull(res.lastRemindedAt());
        verify(reminderRepository).save(any(TaskReminder.class));
    }

    @Test
    void getJuniorsTasksShouldExcludeCurrentManagerAsAssigner() {
        UserResponse junior = new UserResponse(9L, "Junior", "junior@company.com");
        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(organizationService.getJuniorsForUser(USER_EMAIL)).thenReturn(List.of(junior));
        when(repository.findJuniorsTasksExcludingAssigner(List.of(9L), 1L)).thenReturn(List.of());

        List<TaskResponse> result = taskService.getJuniorsTasks(USER_EMAIL);
        assertTrue(result.isEmpty());
        verify(repository).findJuniorsTasksExcludingAssigner(List.of(9L), 1L);
    }
}
