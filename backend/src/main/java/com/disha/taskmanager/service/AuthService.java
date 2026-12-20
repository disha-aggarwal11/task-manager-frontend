package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.*;
import com.disha.taskmanager.entity.*;
import com.disha.taskmanager.exception.InvalidCredentialsException;
import com.disha.taskmanager.repository.*;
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

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final OrganisationRepository organisationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    public AuthService(UserRepository userRepository,
                       DepartmentRepository departmentRepository,
                       OrganisationRepository organisationRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       RefreshTokenService refreshTokenService) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.organisationRepository = organisationRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
    }

    // ── Signup — single transaction, returns JWT immediately ─────────────────

    @Transactional
    public LoginResponse signup(SignupRequest request) {
        String email = request.email().trim().toLowerCase();

        if (userRepository.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An account with this email already exists.");
        }

        boolean wantsMd = "MD".equalsIgnoreCase(request.role());
        Organisation org = resolveOrganisation(request, wantsMd);

        UserEntity user = new UserEntity();
        user.setUsername(request.username().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setActive(true);
        user.setOrganisation(org);

        if (request.designation() != null && !request.designation().isBlank())
            user.setDesignation(request.designation().trim());

        // Role assignment: MD only if org has no MD yet
        if (wantsMd) {
            long existing = userRepository.countByOrganisationIdAndRoleIn(
                    org.getId(), List.of(Role.MD, Role.ADMIN));
            user.setRole(existing > 0 ? Role.EMPLOYEE : Role.MD);
        } else {
            user.setRole(Role.EMPLOYEE);
        }

        UserEntity saved = userRepository.save(user);
        log.info("Signup success: {} as {} in org '{}'",
                saved.getEmail(), saved.getRole(), org.getName());

        // Return JWT in the same transaction — no second lookup needed
        return buildLoginResponse(saved);
    }

    // ── Login ─────────────────────────────────────────────────────────────────

    @Transactional
    public LoginResponse login(LoginRequest request) {
        String email = request.email() != null ? request.email().trim().toLowerCase() : "";
        log.info("Login attempt: {}", email);

        UserEntity user = userRepository.findByEmail(email)
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password."));

        if (!user.isActiveAccount())
            throw new InvalidCredentialsException(
                    "This account has been deactivated. Contact your administrator.");

        if (!passwordEncoder.matches(request.password(), user.getPassword()))
            throw new InvalidCredentialsException("Invalid email or password.");

        // Auto-heal: if account has no org (created before multi-tenancy), give it one
        if (user.getOrganisation() == null) {
            Organisation personal = createPersonalOrg(user.getUsername());
            user.setOrganisation(personal);
            if (user.getRole() == null) user.setRole(Role.EMPLOYEE);
            user = userRepository.save(user);
            log.info("Auto-created org '{}' for legacy user {}", personal.getName(), email);
        }

        boolean rememberMe = request.rememberMe() != null && request.rememberMe();
        return buildLoginResponse(user, rememberMe);
    }

    // ── Token refresh ─────────────────────────────────────────────────────────

    @Transactional
    public LoginResponse refreshToken(RefreshTokenRequest request) {
        RefreshToken rt = refreshTokenService.findByToken(request.refreshToken())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Session expired. Please log in again."));

        refreshTokenService.verifyExpiration(rt);

        UserEntity user = rt.getUser();
        if (!user.isActiveAccount()) {
            refreshTokenService.deleteByUser(user);
            throw new InvalidCredentialsException("Account deactivated.");
        }

        return new LoginResponse(
                jwtService.generateAccessToken(user),
                rt.getToken(),
                UserResponse.from(user));
    }

    // ── Logout ────────────────────────────────────────────────────────────────

    public void logout(String refreshToken) {
        refreshTokenService.findByToken(refreshToken)
                .ifPresent(rt -> refreshTokenService.deleteByUser(rt.getUser()));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    public LoginResponse loginWithUser(UserEntity user) {
        return buildLoginResponse(user);
    }

    private LoginResponse buildLoginResponse(UserEntity user) {
        return buildLoginResponse(user, false);
    }

    private LoginResponse buildLoginResponse(UserEntity user, boolean rememberMe) {
        String accessToken = jwtService.generateAccessToken(user);
        RefreshToken rt = refreshTokenService.createRefreshToken(user, rememberMe);
        return new LoginResponse(accessToken, rt.getToken(), UserResponse.from(user));
    }

    /**
     * Resolves or creates the Organisation for a new user.
     *
     * - MD + orgName  → creates a new org
     * - Employee + orgCode → joins existing org by code
     * - Employee + no code  → creates a personal org named after the user
     *   (useful for people using the app solo / for personal task management)
     */
    private Organisation resolveOrganisation(SignupRequest request, boolean wantsMd) {
        if (wantsMd) {
            String name = (request.orgName() != null && !request.orgName().isBlank())
                    ? request.orgName().trim()
                    : request.username().trim() + "'s Company";
            String code = generateUniqueJoinCode(name);
            return organisationRepository.save(new Organisation(name, code));
        }

        // Employee with a join code — join existing org
        if (request.orgCode() != null && !request.orgCode().isBlank()) {
            return organisationRepository
                    .findByJoinCodeIgnoreCase(request.orgCode().trim())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "No company found with that join code. Please check the code and try again."));
        }

        // Employee with no code — create personal workspace
        String name = request.username().trim() + "'s Workspace";
        String code = generateUniqueJoinCode(name);
        return organisationRepository.save(new Organisation(name, code));
    }

    private Organisation createPersonalOrg(String username) {
        String name = username + "'s Workspace";
        String code = generateUniqueJoinCode(name);
        return organisationRepository.save(new Organisation(name, code));
    }

    private String generateUniqueJoinCode(String orgName) {
        String prefix = orgName.trim().toUpperCase().replaceAll("[^A-Z0-9]", "");
        prefix = prefix.length() >= 4 ? prefix.substring(0, 4) : (prefix.isEmpty() ? "WORK" : prefix);
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        Random rng = new Random();
        for (int i = 0; i < 20; i++) {
            StringBuilder sb = new StringBuilder(prefix).append("-");
            for (int j = 0; j < 4; j++) sb.append(chars.charAt(rng.nextInt(chars.length())));
            String code = sb.toString();
            if (!organisationRepository.existsByJoinCodeIgnoreCase(code)) return code;
        }
        // Ultimate fallback: 8 random chars
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 8; i++) sb.append(chars.charAt(rng.nextInt(chars.length())));
        return sb.toString();
    }
}
