package com.disha.taskmanager.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

/**
 * Stores a broadcast information entry sent by MD/Admin to one or more recipients.
 * Unlike a Task, there is no due date or completion tracking — it is a notification only.
 */
@Entity
@Table(
        name = "information_entries",
        indexes = {
                @Index(name = "idx_info_given_by", columnList = "given_by_id"),
                @Index(name = "idx_info_given_by_date", columnList = "given_by_id, info_date"),
                @Index(name = "idx_info_recipient", columnList = "recipient_id"),
                @Index(name = "idx_info_recipient_date", columnList = "recipient_id, info_date"),
                @Index(name = "idx_info_date", columnList = "info_date"),
                @Index(name = "idx_info_audio_url", columnList = "audio_url")
        }
)
public class InformationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "info_date", nullable = false)
    private LocalDate infoDate;

    @Column(name = "information_details", length = 4000, nullable = false)
    private String informationDetails;

    @Column(name = "audio_url", length = 500)
    private String audioUrl;

    /** The MD/Admin who broadcast this information. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "given_by_id", nullable = false)
    private UserEntity givenBy;

    /** The individual recipient. One row per recipient per broadcast. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recipient_id", nullable = false)
    private UserEntity recipient;

    public InformationEntity() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LocalDate getInfoDate() { return infoDate; }
    public void setInfoDate(LocalDate infoDate) { this.infoDate = infoDate; }

    public String getInformationDetails() { return informationDetails; }
    public void setInformationDetails(String informationDetails) { this.informationDetails = informationDetails; }

    public String getAudioUrl() { return audioUrl; }
    public void setAudioUrl(String audioUrl) { this.audioUrl = audioUrl; }

    public UserEntity getGivenBy() { return givenBy; }
    public void setGivenBy(UserEntity givenBy) { this.givenBy = givenBy; }

    public UserEntity getRecipient() { return recipient; }
    public void setRecipient(UserEntity recipient) { this.recipient = recipient; }
}
