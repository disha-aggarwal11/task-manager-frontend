package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.InformationEntity;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface InformationRepository extends JpaRepository<InformationEntity, Long> {

    @EntityGraph(attributePaths = {"givenBy", "givenBy.department", "recipient", "recipient.department"})
    List<InformationEntity> findByGivenByIdOrderByInfoDateDescIdDesc(Long givenById);

    @EntityGraph(attributePaths = {"givenBy", "givenBy.department", "recipient", "recipient.department"})
    List<InformationEntity> findByRecipientIdOrderByInfoDateDescIdDesc(Long recipientId);

    /** Tenant/user access check for audio attachments referenced by broadcasts. */
    @Query("""
        SELECT COUNT(i) > 0 FROM InformationEntity i
        WHERE i.audioUrl = :audioUrl
          AND (
               i.givenBy.id = :userId
            OR i.recipient.id = :userId
            OR (:isExec = true AND :orgId IS NOT NULL AND i.givenBy.organisation.id = :orgId)
          )
        """)
    boolean canUserAccessAudio(@Param("audioUrl") String audioUrl,
                               @Param("userId") Long userId,
                               @Param("orgId") Long orgId,
                               @Param("isExec") boolean isExec);
}
