package com.disha.taskmanager.entity;

public enum Role {
    USER,
    EMPLOYEE,
    SUPERVISOR,
    MD,
    ADMIN;

    public boolean isExecutive() {
        return this == MD || this == ADMIN;
    }

    public boolean isSupervisorOrAbove() {
        return this == SUPERVISOR || this == MD || this == ADMIN;
    }
}
