package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.TaskReminder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaskReminderRepository extends JpaRepository<TaskReminder, Long> {

    List<TaskReminder> findByRecipientIdOrderBySentAtDesc(Long recipientId);

    void deleteByTaskId(Long taskId);
}
