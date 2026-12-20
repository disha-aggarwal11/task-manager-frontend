package com.disha.taskmanager.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Represents one isolated company / group.
 * Every user, department, task and information entry belongs to exactly one Organisation.
 */
@Entity
@Table(
        name = "organisations",
        indexes = {
                @Index(name = "idx_org_code", columnList = "join_code", unique = true)
        }
)
public class Organisation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Display name of the company / group. */
    @Column(nullable = false, length = 150)
    private String name;

    /**
     * Short alphanumeric code employees use to join this organisation at signup.
     * Generated automatically; MD can share it with their team.
     * Example: "ACME-4F2K"
     */
    @Column(name = "join_code", nullable = false, unique = true, length = 20)
    private String joinCode;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) this.createdAt = LocalDateTime.now();
    }

    public Organisation() {}

    public Organisation(String name, String joinCode) {
        this.name = name;
        this.joinCode = joinCode;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getJoinCode() { return joinCode; }
    public void setJoinCode(String joinCode) { this.joinCode = joinCode; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
