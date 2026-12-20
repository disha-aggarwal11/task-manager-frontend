package com.disha.taskmanager.controller;

import com.disha.taskmanager.dto.ChangePasswordRequest;
import com.disha.taskmanager.dto.ProfileUpdateResponse;
import com.disha.taskmanager.dto.UpdateProfileRequest;
import com.disha.taskmanager.dto.UserResponse;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.UserRepository;
import com.disha.taskmanager.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
public class ProfileController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public ProfileController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @GetMapping("/profile")
    @Transactional(readOnly = true)
    public UserResponse profile(Authentication authentication) {
        UserEntity user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        return UserResponse.from(user);
    }

    @PutMapping("/profile")
    @Transactional
    public ProfileUpdateResponse updateProfile(
            @Valid @RequestBody UpdateProfileRequest request,
            Authentication authentication
    ) {
        UserEntity user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        String newEmail = request.email().trim().toLowerCase();
        String currentEmail = user.getEmail().toLowerCase();

        if (!newEmail.equals(currentEmail) && userRepository.findByEmail(newEmail).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        user.setUsername(request.username().trim());
        user.setEmail(newEmail);
        UserEntity savedUser = userRepository.save(user);

        String newAccessToken = !newEmail.equals(currentEmail)
                ? jwtService.generateAccessToken(savedUser)
                : null;

        UserResponse dto = UserResponse.from(savedUser);
        return new ProfileUpdateResponse(
                dto.id(),
                dto.username(),
                dto.email(),
                dto.createdAt(),
                dto.role(),
                dto.designation(),
                dto.departmentId(),
                dto.departmentName(),
                dto.managerId(),
                dto.managerName(),
                dto.active(),
                dto.organisationId(),
                dto.organisationName(),
                dto.joinCode(),
                newAccessToken
        );
    }

    @PutMapping("/profile/password")
    @Transactional
    public ResponseEntity<Map<String, String>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            Authentication authentication
    ) {
        UserEntity user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }
}
