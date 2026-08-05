package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.TaskEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface TaskRepository extends JpaRepository<TaskEntity, Long> {

    long countByCompleted(boolean completed);

    long countByCompletedFalseAndDueDateBefore(LocalDate date);

    List<TaskEntity> findTop5ByOrderByIdDesc();
}
