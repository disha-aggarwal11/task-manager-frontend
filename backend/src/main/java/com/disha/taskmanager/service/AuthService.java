package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.LoginRequest;
import com.disha.taskmanager.dto.LoginResponse;
import com.disha.taskmanager.dto.RefreshTokenRequest;
import com.disha.taskmanager.dto.SignupRequest;
import com.disha.taskmanager.dto.UserResponse;
import com.disha.taskmanager.entity.Department;
import com.disha.taskmanager.entity.Organisation;
import com.disha.taskmanager.entity.RefreshToken;
import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.exception.InvalidCredentialsException;
import com.disha.taskmanager.repository.DepartmentRepository;
import com.disha.taskmanager.repository.OrganisationRepository;
import com.disha.taskmanager.repository.UserRepository;
import com.disha.taskmanager.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Random;

@Service
public class AuthService {

    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final OrganisationRepository organisationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    public AuthService(
            UserRepository userRepository,
            DepartmentRepository departmentRepository,
            OrganisationRepository organisationRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            RefreshTokenService refreshTokenService
    ) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.organisationRepository = organisationRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
    }

    @Transactional
    public UserResponse signup(SignupRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();

        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        boolean wantsMd = "MD".equalsIgnoreCase(request.role());

        Organisation organisation;

        if (wantsMd) {
            // ── MD path: create a brand new organisation ──────────────────────
            if (request.orgName() == null || request.orgName().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Organisation name is required when signing up as MD.");
            }
            String joinCode = generateUniqueJoinCode(request.orgName());
            organisation = organisationRepository.save(
                    new Organisation(request.orgName().trim(), joinCode));

        } else {
            // ── Employee path: join an existing org by code ───────────────────
            if (request.orgCode() == null || request.orgCode().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Organisation join code is required. Ask your MD for the code.");
            }
            organisation = organisationRepository
                    .findByJoinCodeIgnoreCase(request.orgCode().trim())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "No organisation found with that join code. Please check with your MD."));
        }

        UserEntity user = new UserEntity();
        user.setUsername(request.username().trim());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setActive(true);
        user.setOrganisation(organisation);

        if (request.designation() != null && !request.designation().isBlank()) {
            user.setDesignation(request.designation().trim());
        }

        if (request.departmentId() != null) {
            Department department = departmentRepository.findById(request.departmentId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "Selected department not found."));
            // Verify dept belongs to same org
            if (department.getOrganisation() == null ||
                    !department.getOrganisation().getId().equals(organisation.getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Selected department does not belong to your organisation.");
            }
            user.setDepartment(department);
        }

        // Role assignment
        if (wantsMd) {
            // Check if org already has an MD (edge case: two MDs signing up simultaneously)
            long existingMds = userRepository.countByOrganisationIdAndRoleIn(
                    organisation.getId(), List.of(Role.MD, Role.ADMIN));
            user.setRole(existingMds > 0 ? Role.EMPLOYEE : Role.MD);
        } else {
            user.setRole(Role.EMPLOYEE);
        }

        return UserResponse.from(userRepository.save(user));
    }

    /** Sign up and immediately return a LoginResponse so the caller gets a JWT. */
    @Transactional
    public LoginResponse signupAndLogin(SignupRequest request, UserResponse created) {
        UserEntity user = userRepository.findByEmail(created.email())
                .orElseThrow(() -> new RuntimeException("User not found after signup"));
        return loginWithUser(user);
    }

    public LoginResponse login(LoginRequest request) {
        String normalizedEmail = request.email() != null
                ? request.email().trim().toLowerCase() : "";
        logger.info("Login request received for email: {}", normalizedEmail);

        UserEntity user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        if (!user.isActiveAccount()) {
            throw new InvalidCredentialsException(
                    "This account has been deactivated. Contact your MD or Administrator.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        String accessToken = jwtService.generateToken(user);
        boolean rememberMe = request.rememberMe() != null && request.rememberMe();
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user, rememberMe);

        return new LoginResponse(accessToken, refreshToken.getToken(), UserResponse.from(user));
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

        return new LoginResponse(
                jwtService.generateAccessToken(user),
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
        return new LoginResponse(accessToken, refreshToken.getToken(), UserResponse.from(user));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    /**
     * Generates a short, human-readable join code like "ACME-4F2K".
     * Uses first 4 letters of the org name + 4 random alphanumeric chars.
     * Retries up to 10 times to avoid collisions.
     */
    private String generateUniqueJoinCode(String orgName) {
        String prefix = orgName.trim().toUpperCase()
                .replaceAll("[^A-Z0-9]", "");
        prefix = prefix.length() >= 4 ? prefix.substring(0, 4) : prefix;

        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        Random rng = new Random();

        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder sb = new StringBuilder(prefix).append("-");
            for (int i = 0; i < 4; i++) {
                sb.append(chars.charAt(rng.nextInt(chars.length())));
            }
            String code = sb.toString();
            if (!organisationRepository.existsByJoinCodeIgnoreCase(code)) {
                return code;
            }
        }
        // Fallback: 8 fully random chars
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 8; i++) {
            sb.append(chars.charAt(rng.nextInt(chars.length())));
        }
        return sb.toString();
    }
}
