package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.InformationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InformationRepository extends JpaRepository<InformationEntity, Long> {

    /** All information entries sent by a particular sender, newest first. */
    List<InformationEntity> findByGivenByIdOrderByInfoDateDescIdDesc(Long givenById);

    /** All information entries received by a particular recipient, newest first. */
    List<InformationEntity> findByRecipientIdOrderByInfoDateDescIdDesc(Long recipientId);
}
