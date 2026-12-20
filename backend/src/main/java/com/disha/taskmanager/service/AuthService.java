package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.LoginRequest;
import com.disha.taskmanager.dto.LoginResponse;
import com.disha.taskmanager.dto.RefreshTokenRequest;
import com.disha.taskmanager.dto.SignupRequest;
import com.disha.taskmanager.dto.UserResponse;
import com.disha.taskmanager.entity.Department;
import com.disha.taskmanager.entity.RefreshToken;
import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.exception.InvalidCredentialsException;
import com.disha.taskmanager.repository.DepartmentRepository;
import com.disha.taskmanager.repository.UserRepository;
import com.disha.taskmanager.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository repository;
    private final DepartmentRepository departmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    @Value("${app.bootstrap-md-email:}")
    private String bootstrapMdEmail;

    public AuthService(
            UserRepository repository,
            DepartmentRepository departmentRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            RefreshTokenService refreshTokenService
    ) {
        this.repository = repository;
        this.departmentRepository = departmentRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
    }

    public UserResponse signup(SignupRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();

        if (repository.findByEmail(normalizedEmail).isPresent()) {
            throw new InvalidCredentialsException("Email already exists.");
        }

        UserEntity user = new UserEntity();
        user.setUsername(request.username().trim());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setActive(true);

        if (request.designation() != null && !request.designation().isBlank()) {
            user.setDesignation(request.designation().trim());
        }

        if (request.departmentId() != null && departmentRepository != null) {
            Department department = departmentRepository.findById(request.departmentId())
                    .orElseThrow(() -> new RuntimeException("Selected department not found."));
            user.setDepartment(department);
        }

        // Determine role: honour the requested role but enforce one-MD-per-system rule.
        boolean wantsMd = "MD".equalsIgnoreCase(request.role());
        boolean isBootstrapMd = bootstrapMdEmail != null
                && !bootstrapMdEmail.isBlank()
                && bootstrapMdEmail.trim().equalsIgnoreCase(normalizedEmail);

        if (wantsMd || isBootstrapMd) {
            // Allow MD only if no MD/Admin exists yet in the entire system.
            boolean mdExists = repository.countByRoleIn(java.util.List.of(Role.MD, Role.ADMIN)) > 0;
            user.setRole(mdExists ? Role.EMPLOYEE : Role.MD);
        } else {
            user.setRole(Role.EMPLOYEE);
        }

        UserEntity savedUser = repository.save(user);
        return UserResponse.from(savedUser);
    }

    public LoginResponse login(LoginRequest request) {
        String normalizedEmail = request.email() != null ? request.email().trim().toLowerCase() : "";
        logger.info("Login request received for email: {}", normalizedEmail);

        UserEntity user = repository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        if (!user.isActiveAccount()) {
            throw new InvalidCredentialsException("This account has been deactivated. Contact your MD or Administrator.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        String accessToken = jwtService.generateToken(user);

        boolean rememberMe = request.rememberMe() != null && request.rememberMe();
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user, rememberMe);

        return new LoginResponse(
                accessToken,
                refreshToken.getToken(),
                UserResponse.from(user)
        );
    }

    public LoginResponse refreshToken(RefreshTokenRequest request) {
        RefreshToken refreshToken = refreshTokenService
                .findByToken(request.refreshToken())
                .orElseThrow(() -> new RuntimeException("Refresh Token not found"));

        refreshTokenService.verifyExpiration(refreshToken);

        UserEntity user = refreshToken.getUser();
        if (!user.isActiveAccount()) {
            refreshTokenService.deleteByUser(user);
            throw new InvalidCredentialsException("This account has been deactivated.");
        }

        String accessToken = jwtService.generateAccessToken(user);

        return new LoginResponse(
                accessToken,
                refreshToken.getToken(),
                UserResponse.from(user)
        );
    }

    public void logout(String refreshToken) {
        RefreshToken token = refreshTokenService.findByToken(refreshToken)
                .orElseThrow(() -> new RuntimeException("Token not found"));

        refreshTokenService.deleteByUser(token.getUser());
    }

    public LoginResponse loginWithUser(UserEntity user) {
        String accessToken = jwtService.generateAccessToken(user);
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user);

        return new LoginResponse(
                accessToken,
                refreshToken.getToken(),
                UserResponse.from(user)
        );
    }

    /** Sign up and immediately return a LoginResponse so the caller gets a JWT. */
    public LoginResponse signupAndLogin(SignupRequest request, UserResponse created) {
        // Re-fetch the full entity so we have the correct role embedded in the JWT
        UserEntity user = repository.findByEmail(created.email())
                .orElseThrow(() -> new RuntimeException("User not found after signup"));
        return loginWithUser(user);
    }
}
