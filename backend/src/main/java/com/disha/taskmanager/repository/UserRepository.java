package com.disha.taskmanager.repository;

import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Long> {

    Optional<UserEntity> findByEmail(String email);

    Optional<UserEntity> findByEmailIgnoreCase(String email);

    List<UserEntity> findAllByOrderByUsernameAsc();

    List<UserEntity> findByDepartmentIdOrderByUsernameAsc(Long departmentId);

    List<UserEntity> findByManagerIdOrderByUsernameAsc(Long managerId);

    long countByDepartmentId(Long departmentId);

    long countByRoleIn(Collection<Role> roles);
}
