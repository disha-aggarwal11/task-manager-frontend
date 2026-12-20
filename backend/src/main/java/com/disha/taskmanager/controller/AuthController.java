package com.disha.taskmanager.controller;

import com.disha.taskmanager.dto.LoginRequest;
import com.disha.taskmanager.dto.LoginResponse;
import com.disha.taskmanager.dto.RefreshTokenRequest;
import com.disha.taskmanager.service.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import com.disha.taskmanager.dto.ForgotPasswordRequest;
import com.disha.taskmanager.dto.ResetPasswordRequest;
import com.disha.taskmanager.service.EmailService;
import com.disha.taskmanager.service.PasswordResetService;
import jakarta.validation.Valid;
import com.disha.taskmanager.dto.SignupRequest;
import com.disha.taskmanager.dto.UserResponse;
import com.disha.taskmanager.util.CookieUtil;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final EmailService emailService;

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

        UserResponse created = authService.signup(request);
        // Auto-login: generate token so frontend can navigate directly to the right dashboard
        LoginResponse loginResponse = authService.signupAndLogin(request, created);
        CookieUtil.addRefreshTokenCookie(response, loginResponse.refreshToken(), false);
        return ResponseEntity.ok(
                new LoginResponse(loginResponse.accessToken(), null, loginResponse.user())
        );
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @RequestBody LoginRequest request,
            HttpServletResponse response) {

        LoginResponse loginResponse = authService.login(request);

        boolean rememberMe = request.rememberMe() != null && request.rememberMe();
        CookieUtil.addRefreshTokenCookie(
                response,
                loginResponse.refreshToken(),
                rememberMe
        );

        return ResponseEntity.ok(
                new LoginResponse(
                        loginResponse.accessToken(),
                        null,
                        loginResponse.user()
                )
        );
    }
    @PostMapping("/refresh-token")
    public ResponseEntity<LoginResponse> refreshToken(
            @CookieValue(name = "refreshToken", required = false) String refreshTokenCookie,
            @RequestBody(required = false) RefreshTokenRequest requestBody) {

        String token = (requestBody != null && requestBody.refreshToken() != null && !requestBody.refreshToken().isBlank())
                ? requestBody.refreshToken()
                : refreshTokenCookie;

        if (token == null || token.isBlank()) {
            return ResponseEntity.status(401).build();
        }

        return ResponseEntity.ok(
                authService.refreshToken(new RefreshTokenRequest(token))
        );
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
                // Ignore if token is already invalidated
            }
        }

        CookieUtil.clearRefreshTokenCookie(response);

        return ResponseEntity.ok(
                "Logged out successfully"
        );
    }
    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgotPassword(
            @RequestBody ForgotPasswordRequest request
    ) {
        String token = passwordResetService.createPasswordResetToken(
                request.email()
        );

        emailService.sendPasswordResetEmail(
                request.email(),
                token
        );

        return ResponseEntity.ok(
                "Password reset email sent successfully."
        );
    }
    @PostMapping("/reset-password/{token}")
    public ResponseEntity<String> resetPassword(

            @PathVariable String token,

            @RequestBody ResetPasswordRequest request
    ) {

        passwordResetService.resetPassword(
                token,
                request.newPassword()
        );

        return ResponseEntity.ok(
                "Password updated successfully."
        );
    }
}