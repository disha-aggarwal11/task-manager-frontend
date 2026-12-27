package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.TaskEntity;
import com.disha.taskmanager.entity.UserEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<TaskEntity, Long> {

    @EntityGraph(attributePaths = {"assignedBy", "assignedBy.department", "assignedTo", "assignedTo.department", "user", "user.department"})
    List<TaskEntity> findByUser(UserEntity user);

    Optional<TaskEntity> findByIdAndUser(Long id, UserEntity user);

    @EntityGraph(attributePaths = {"assignedBy", "assignedBy.department", "assignedTo", "assignedTo.department", "user", "user.department"})
    Page<TaskEntity> findByUser(UserEntity user, Pageable pageable);

    @Query("SELECT COUNT(t) FROM TaskEntity t WHERE t.user = :user")
    long countByUser(@Param("user") UserEntity user);

    @Query("SELECT COUNT(t) FROM TaskEntity t WHERE t.user = :user AND t.completed = :completed")
    long countByUserAndCompleted(@Param("user") UserEntity user, @Param("completed") boolean completed);

    @Query("SELECT COUNT(t) FROM TaskEntity t WHERE t.user = :user AND t.completed = false AND t.dueDate < :date")
    long countByUserAndCompletedFalseAndDueDateBefore(@Param("user") UserEntity user, @Param("date") LocalDate date);

    List<TaskEntity> findTop5ByUserOrderByIdDesc(UserEntity user);

    @EntityGraph(attributePaths = {"assignedBy", "assignedBy.department", "assignedTo", "assignedTo.department", "user", "user.department"})
    @Query("SELECT t FROM TaskEntity t WHERE t.user = :user AND t.completed = false AND t.dueDate IS NOT NULL ORDER BY t.dueDate ASC")
    List<TaskEntity> findByUserAndCompletedFalseAndDueDateIsNotNullOrderByDueDateAsc(@Param("user") UserEntity user);

    @EntityGraph(attributePaths = {"assignedBy", "assignedBy.department", "assignedTo", "assignedTo.department", "user", "user.department"})
    @Query("SELECT t FROM TaskEntity t WHERE t.assignedBy.id = :assignedById AND t.user.organisation.id = :orgId ORDER BY t.dateGiven DESC, t.id DESC")
    List<TaskEntity> findByAssignedByIdAndOrgId(@Param("assignedById") Long assignedById, @Param("orgId") Long orgId);

    @EntityGraph(attributePaths = {"assignedBy", "assignedBy.department", "assignedTo", "assignedTo.department", "user", "user.department"})
    @Query("SELECT t FROM TaskEntity t WHERE t.user.organisation.id = :orgId AND t.interDept = true AND t.completed = :completed ORDER BY t.completedAt DESC NULLS LAST, t.id DESC")
    List<TaskEntity> findInterDeptByOrgId(@Param("orgId") Long orgId, @Param("completed") boolean completed);

    @EntityGraph(attributePaths = {"assignedBy", "assignedBy.department", "assignedTo", "assignedTo.department", "user", "user.department"})
    @Query("SELECT t FROM TaskEntity t WHERE t.user.organisation.id = :orgId AND t.interDept = false AND t.assignedBy IS NOT NULL AND t.completed = :completed ORDER BY t.completedAt DESC NULLS LAST, t.id DESC")
    List<TaskEntity> findMdAssignedByOrgId(@Param("orgId") Long orgId, @Param("completed") boolean completed);

    @EntityGraph(attributePaths = {"assignedBy", "assignedBy.department", "assignedTo", "assignedTo.department", "user", "user.department"})
    @Query("""
        SELECT t FROM TaskEntity t
        WHERE t.user.id IN :juniorIds
          AND (t.assignedBy IS NULL OR t.assignedBy.id <> :managerId)
        ORDER BY t.completedAt DESC NULLS LAST, t.dateGiven DESC, t.id DESC
        """)
    List<TaskEntity> findJuniorsTasksExcludingAssigner(
            @Param("juniorIds") Collection<Long> juniorIds,
            @Param("managerId") Long managerId);

    @EntityGraph(attributePaths = {"assignedBy", "assignedBy.department", "assignedTo", "assignedTo.department", "user", "user.department"})
    List<TaskEntity> findByAssignedToIdAndCompletedFalseOrderByDueDateAscIdAsc(Long assignedToId);

    @EntityGraph(attributePaths = {"assignedBy", "assignedBy.department", "assignedTo", "assignedTo.department", "user", "user.department"})
    List<TaskEntity> findByAssignedToIdAndCompletedTrueOrderByCompletedAtDescIdDesc(Long assignedToId);

    /** Tenant/user access check for audio attachments referenced by tasks. */
    @Query("""
        SELECT COUNT(t) > 0 FROM TaskEntity t
        WHERE t.audioUrl = :audioUrl
          AND (
               t.user.id = :userId
            OR (t.assignedTo IS NOT NULL AND t.assignedTo.id = :userId)
            OR (t.assignedBy IS NOT NULL AND t.assignedBy.id = :userId)
            OR (:isExec = true AND :orgId IS NOT NULL AND t.user.organisation.id = :orgId)
          )
        """)
    boolean canUserAccessAudio(@Param("audioUrl") String audioUrl,
                               @Param("userId") Long userId,
                               @Param("orgId") Long orgId,
                               @Param("isExec") boolean isExec);

    long countByCompleted(boolean completed);

    long countByCompletedFalseAndDueDateBefore(LocalDate date);

    List<TaskEntity> findTop5ByOrderByIdDesc();
}
