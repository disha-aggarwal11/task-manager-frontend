package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.*;
import com.disha.taskmanager.entity.*;
import com.disha.taskmanager.exception.InvalidCredentialsException;
import com.disha.taskmanager.repository.*;
import com.disha.taskmanager.security.JwtService;
import com.disha.taskmanager.util.LogMaskUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.util.List;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    // Pre-computed dummy BCrypt hash to equalize login timing for non-existent accounts
    private static final String DUMMY_PASSWORD_HASH =
            "$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5R0g7g6z9sI1r8gT6E9rC6V2e3e1K";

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

    @Transactional
    public LoginResponse signup(SignupRequest request) {
        String email = request.email().trim().toLowerCase();

        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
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

        if (request.designation() != null && !request.designation().isBlank()) {
            user.setDesignation(request.designation().trim());
        }

        if (wantsMd) {
            long existing = userRepository.countByOrganisationIdAndRoleIn(
                    org.getId(), List.of(Role.MD, Role.ADMIN));
            user.setRole(existing > 0 ? Role.EMPLOYEE : Role.MD);
        } else {
            user.setRole(Role.EMPLOYEE);
        }

        UserEntity saved;
        try {
            saved = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An account with this email already exists.");
        }

        log.info("Signup success: {} as {} in orgId={}",
                LogMaskUtil.maskEmail(saved.getEmail()), saved.getRole(), org.getId());

        return buildLoginResponse(saved);
    }

    @Transactional
    public LoginResponse login(LoginRequest request) {
        String email = request.email() != null ? request.email().trim().toLowerCase() : "";
        log.info("Login attempt: {}", LogMaskUtil.maskEmail(email));

        UserEntity user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null) {
            // Timing mitigation against email enumeration
            passwordEncoder.matches(request.password() != null ? request.password() : "", DUMMY_PASSWORD_HASH);
            throw new InvalidCredentialsException("Invalid email or password.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new InvalidCredentialsException("Invalid email or password.");
        }

        if (!user.isActiveAccount()) {
            log.warn("Login blocked for deactivated account: {}", LogMaskUtil.maskEmail(email));
            throw new InvalidCredentialsException("Invalid email or password.");
        }

        if (user.getOrganisation() == null) {
            Organisation personal = createPersonalOrg(user.getUsername());
            user.setOrganisation(personal);
            if (user.getRole() == null) user.setRole(Role.EMPLOYEE);
            user = userRepository.save(user);
            log.info("Auto-created personal orgId={} for legacy user {}",
                    personal.getId(), LogMaskUtil.maskEmail(email));
        }

        boolean rememberMe = request.rememberMe() != null && request.rememberMe();
        return buildLoginResponse(user, rememberMe);
    }

    /**
     * Validates the incoming refresh token, rotates it to a brand-new token (invalidating the old one),
     * and returns the new access token + rotated raw refresh token (for the controller to place in an HttpOnly cookie).
     */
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

        RefreshToken rotated = refreshTokenService.rotateRefreshToken(rt);
        return new LoginResponse(
                jwtService.generateAccessToken(user),
                rotated.getToken(),
                UserResponse.from(user));
    }

    @Transactional
    public void logout(String refreshToken) {
        refreshTokenService.findByToken(refreshToken)
                .ifPresent(rt -> refreshTokenService.deleteByUser(rt.getUser()));
    }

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

    private Organisation resolveOrganisation(SignupRequest request, boolean wantsMd) {
        if (wantsMd) {
            String name = (request.orgName() != null && !request.orgName().isBlank())
                    ? request.orgName().trim()
                    : request.username().trim() + "'s Company";
            String code = generateUniqueJoinCode(name);
            return organisationRepository.save(new Organisation(name, code));
        }

        if (request.orgCode() != null && !request.orgCode().isBlank()) {
            return organisationRepository
                    .findByJoinCodeIgnoreCase(request.orgCode().trim())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "No company found with that join code. Please check the code and try again."));
        }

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
        for (int i = 0; i < 20; i++) {
            StringBuilder sb = new StringBuilder(prefix).append("-");
            for (int j = 0; j < 4; j++) {
                sb.append(CODE_CHARS.charAt(SECURE_RANDOM.nextInt(CODE_CHARS.length())));
            }
            String code = sb.toString();
            if (!organisationRepository.existsByJoinCodeIgnoreCase(code)) return code;
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 8; i++) {
            sb.append(CODE_CHARS.charAt(SECURE_RANDOM.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }
}
