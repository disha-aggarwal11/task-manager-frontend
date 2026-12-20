package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.TaskEntity;
import com.disha.taskmanager.entity.UserEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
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

    // ── Enterprise workflow queries ────────────────────────────────────────────

    List<TaskEntity> findByAssignedByIdOrderByDateGivenDescIdDesc(Long assignedById);

    List<TaskEntity> findByAssignedByIdAndCompletedOrderByCompletedAtDescIdDesc(Long assignedById, boolean completed);

    List<TaskEntity> findByInterDeptTrueAndCompletedOrderByCompletedAtDescIdDesc(boolean completed);

    List<TaskEntity> findByInterDeptFalseAndCompletedOrderByCompletedAtDescIdDesc(boolean completed);

    List<TaskEntity> findByInterDeptFalseAndAssignedByIsNotNullAndCompletedOrderByCompletedAtDescIdDesc(boolean completed);

    @Query("""
            SELECT t FROM TaskEntity t
            WHERE t.user.id IN :juniorIds
              AND (t.assignedBy IS NULL OR t.assignedBy.id <> :managerId)
            ORDER BY t.completedAt DESC NULLS LAST, t.dateGiven DESC, t.id DESC
            """)
    List<TaskEntity> findJuniorsTasksExcludingAssigner(
            @Param("juniorIds") Collection<Long> juniorIds,
            @Param("managerId") Long managerId);

    // ── Employee dashboard: tasks assigned TO the current user ────────────────

    /** Pending tasks received by this employee — ordered by nearest due date first */
    List<TaskEntity> findByAssignedToIdAndCompletedFalseOrderByDueDateAscIdAsc(Long assignedToId);

    /** Completed tasks received by this employee — most recently completed first */
    List<TaskEntity> findByAssignedToIdAndCompletedTrueOrderByCompletedAtDescIdDesc(Long assignedToId);
}
