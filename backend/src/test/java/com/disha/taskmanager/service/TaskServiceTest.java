package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.TaskRequest;
import com.disha.taskmanager.dto.TaskResponse;
import com.disha.taskmanager.entity.TaskEntity;
import com.disha.taskmanager.entity.UserEntity;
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

    @InjectMocks
    private TaskService taskService;

    private UserEntity user;

    @BeforeEach
    void setUp() {
        user = new UserEntity();
        user.setId(1L);
        user.setUsername("Disha");
        user.setEmail(USER_EMAIL);
    }

    @Test
    void createTaskShouldSaveTaskSuccessfully() {
        TaskRequest request = new TaskRequest(
                "Learn Spring",
                "Finish Mockito",
                false
        );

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
        verify(repository).findByUser(user);
    }

    @Test
    void getTaskByIdShouldReturnTask() {
        TaskEntity task = new TaskEntity(1L, "Learn Spring", "Practice Mockito", false);

        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByIdAndUser(1L, user)).thenReturn(Optional.of(task));

        TaskResponse response = taskService.getById(1L, USER_EMAIL);

        assertEquals(1L, response.id());
        assertEquals("Learn Spring", response.title());
        assertEquals("Practice Mockito", response.description());
        assertFalse(response.completed());

        verify(repository).findByIdAndUser(1L, user);
    }

    @Test
    void getTaskByIdShouldThrowExceptionWhenTaskNotFound() {
        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByIdAndUser(1L, user)).thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> taskService.getById(1L, USER_EMAIL)
        );

        assertEquals("Task not found.", exception.getMessage());
        verify(repository).findByIdAndUser(1L, user);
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
        assertEquals("New Desc", response.description());
        assertTrue(response.completed());
        assertEquals("HIGH", response.priority());
        assertEquals("COMPLETED", response.status());

        verify(repository).findByIdAndUser(1L, user);
        verify(repository).save(existingTask);
    }

    @Test
    void updateTaskShouldThrowExceptionWhenTaskNotFound() {
        TaskRequest request = new TaskRequest("New", "New Desc", true);

        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByIdAndUser(1L, user)).thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> taskService.updateTask(1L, request, USER_EMAIL)
        );

        assertEquals("Task not found.", exception.getMessage());
        verify(repository).findByIdAndUser(1L, user);
        verify(repository, never()).save(any(TaskEntity.class));
    }

    @Test
    void deleteShouldDeleteTaskSuccessfully() {
        TaskEntity existingTask = new TaskEntity(1L, "Task", "Desc", false);

        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByIdAndUser(1L, user)).thenReturn(Optional.of(existingTask));

        taskService.delete(1L, USER_EMAIL);

        verify(repository).delete(existingTask);
    }

    @Test
    void deleteShouldThrowExceptionWhenTaskNotFound() {
        when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
        when(repository.findByIdAndUser(1L, user)).thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> taskService.delete(1L, USER_EMAIL)
        );

        assertEquals("Task not found.", exception.getMessage());
        verify(repository, never()).delete(any(TaskEntity.class));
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
        verify(repository).findByUser(eq(user), any(Pageable.class));
    }
}
