package com.disha.taskmanager.controller;

import com.disha.taskmanager.dto.ForgotPasswordRequest;
import com.disha.taskmanager.dto.LoginRequest;
import com.disha.taskmanager.dto.LoginResponse;
import com.disha.taskmanager.dto.RefreshTokenRequest;
import com.disha.taskmanager.dto.ResetPasswordRequest;
import com.disha.taskmanager.dto.SignupRequest;
import com.disha.taskmanager.service.AuthService;
import com.disha.taskmanager.service.EmailService;
import com.disha.taskmanager.service.PasswordResetService;
import com.disha.taskmanager.util.CookieUtil;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private static final String GENERIC_RESET_MESSAGE =
            "If an account exists for that email, a password reset link has been sent.";

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final EmailService emailService;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${app.cookie.same-site:Lax}")
    private String cookieSameSite;

    public AuthController(
            AuthService authService,
            PasswordResetService passwordResetService,
            EmailService emailService
    ) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.emailService = emailService;
    }

    @PostMapping("/signup")
    public ResponseEntity<LoginResponse> signup(
            @Valid @RequestBody SignupRequest request,
            HttpServletResponse response) {
        LoginResponse loginResponse = authService.signup(request);
        CookieUtil.addRefreshTokenCookie(
                response, loginResponse.refreshToken(), false, cookieSecure, cookieSameSite);
        return ResponseEntity.ok(
                new LoginResponse(loginResponse.accessToken(), null, loginResponse.user()));
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response) {

        LoginResponse loginResponse = authService.login(request);
        boolean rememberMe = request.rememberMe() != null && request.rememberMe();
        CookieUtil.addRefreshTokenCookie(
                response, loginResponse.refreshToken(), rememberMe, cookieSecure, cookieSameSite);

        return ResponseEntity.ok(
                new LoginResponse(loginResponse.accessToken(), null, loginResponse.user()));
    }

    @PostMapping("/refresh-token")
    public ResponseEntity<LoginResponse> refreshToken(
            @CookieValue(name = "refreshToken", required = false) String refreshTokenCookie,
            @RequestBody(required = false) RefreshTokenRequest requestBody,
            HttpServletResponse response) {

        String token = (requestBody != null && requestBody.refreshToken() != null && !requestBody.refreshToken().isBlank())
                ? requestBody.refreshToken()
                : refreshTokenCookie;

        if (token == null || token.isBlank()) {
            return ResponseEntity.status(401).build();
        }

        LoginResponse rotated = authService.refreshToken(new RefreshTokenRequest(token));
        // Rotate cookie and do NOT expose refreshToken in JSON response body
        CookieUtil.addRefreshTokenCookie(
                response, rotated.refreshToken(), false, cookieSecure, cookieSameSite);
        return ResponseEntity.ok(
                new LoginResponse(rotated.accessToken(), null, rotated.user()));
    }

    @PostMapping("/logout")
    public ResponseEntity<String> logout(
            @CookieValue(name = "refreshToken", required = false) String refreshTokenCookie,
            @RequestBody(required = false) RefreshTokenRequest requestBody,
            HttpServletResponse response) {

        String token = (requestBody != null && requestBody.refreshToken() != null && !requestBody.refreshToken().isBlank())
                ? requestBody.refreshToken()
                : refreshTokenCookie;

        if (token != null && !token.isBlank()) {
            try {
                authService.logout(token);
            } catch (Exception e) {
                log.debug("Logout token cleanup skipped: {}", e.getMessage());
            }
        }

        CookieUtil.clearRefreshTokenCookie(response, cookieSecure, cookieSameSite);
        return ResponseEntity.ok("Logged out successfully");
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {
        String email = request.email().trim().toLowerCase();
        try {
            String token = passwordResetService.createPasswordResetToken(email);
            emailService.sendPasswordResetEmail(email, token);
        } catch (RuntimeException ex) {
            // Suppress user-existence errors to prevent email enumeration
            log.debug("Password reset requested for non-actionable account");
        }
        return ResponseEntity.ok(GENERIC_RESET_MESSAGE);
    }

    @PostMapping("/reset-password/{token}")
    public ResponseEntity<String> resetPassword(
            @PathVariable String token,
            @Valid @RequestBody ResetPasswordRequest request) {

        passwordResetService.resetPassword(token, request.newPassword());
        return ResponseEntity.ok("Password updated successfully.");
    }
}
