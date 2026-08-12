package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.TaskEntity;
import com.disha.taskmanager.entity.UserEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<TaskEntity, Long> {

    List<TaskEntity> findByUser(UserEntity user);

    Optional<TaskEntity> findByIdAndUser(Long id, UserEntity user);

    Page<TaskEntity> findByUser(UserEntity user, Pageable pageable);

    @Query("SELECT COUNT(t) FROM TaskEntity t WHERE t.user = :user")
    long countByUser(@Param("user") UserEntity user);

    @Query("SELECT COUNT(t) FROM TaskEntity t WHERE t.user = :user AND t.completed = :completed")
    long countByUserAndCompleted(@Param("user") UserEntity user, @Param("completed") boolean completed);

    @Query("SELECT COUNT(t) FROM TaskEntity t WHERE t.user = :user AND t.completed = false AND t.dueDate < :date")
    long countByUserAndCompletedFalseAndDueDateBefore(@Param("user") UserEntity user, @Param("date") LocalDate date);

    List<TaskEntity> findTop5ByUserOrderByIdDesc(UserEntity user);

    long countByCompleted(boolean completed);

    long countByCompletedFalseAndDueDateBefore(LocalDate date);

    List<TaskEntity> findTop5ByOrderByIdDesc();

    @Query("SELECT t FROM TaskEntity t WHERE t.user = :user AND t.completed = false AND t.dueDate IS NOT NULL ORDER BY t.dueDate ASC")
    List<TaskEntity> findByUserAndCompletedFalseAndDueDateIsNotNullOrderByDueDateAsc(@Param("user") UserEntity user);
}
