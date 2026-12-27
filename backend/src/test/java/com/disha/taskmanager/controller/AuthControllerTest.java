package com.disha.taskmanager.controller;

import com.disha.taskmanager.dto.*;
import com.disha.taskmanager.security.JwtService;
import com.disha.taskmanager.security.OAuth2LoginSuccessHandler;
import com.disha.taskmanager.service.AuthService;
import com.disha.taskmanager.service.EmailService;
import com.disha.taskmanager.service.PasswordResetService;
import com.disha.taskmanager.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AuthController.class)
@AutoConfigureMockMvc(addFilters = false)
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private PasswordResetService passwordResetService;

    @MockitoBean
    private EmailService emailService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private OAuth2LoginSuccessHandler successHandler;

    @Test
    void signupShouldReturnAccessTokenAndSetHttpOnlyCookie() throws Exception {
        SignupRequest request = new SignupRequest("Kiara", "kiara@gmail.com", "kiara123");
        UserResponse user = new UserResponse(1L, "Kiara", "kiara@gmail.com");
        LoginResponse response = new LoginResponse("access-token", "refresh-token", user);

        when(authService.signup(any(SignupRequest.class))).thenReturn(response);

        mockMvc.perform(post("/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("access-token"))
                .andExpect(jsonPath("$.refreshToken").doesNotExist())
                .andExpect(jsonPath("$.user.id").value(1))
                .andExpect(jsonPath("$.user.username").value("Kiara"))
                .andExpect(jsonPath("$.user.email").value("kiara@gmail.com"))
                .andExpect(cookie().exists("refreshToken"))
                .andExpect(cookie().httpOnly("refreshToken", true));

        verify(authService).signup(any(SignupRequest.class));
    }

    @Test
    void loginShouldReturnAccessTokenAndSetRefreshCookie() throws Exception {
        LoginRequest request = new LoginRequest("kiara@gmail.com", "kiara123");
        LoginResponse response = new LoginResponse("access-token", "refresh-token");

        when(authService.login(any(LoginRequest.class))).thenReturn(response);

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("access-token"))
                .andExpect(jsonPath("$.refreshToken").doesNotExist())
                .andExpect(cookie().exists("refreshToken"))
                .andExpect(cookie().httpOnly("refreshToken", true));

        verify(authService).login(any(LoginRequest.class));
    }

    @Test
    void refreshTokenShouldRotateCookieAndHideRefreshTokenFromBody() throws Exception {
        LoginResponse rotated = new LoginResponse("new-access-token", "new-refresh-token");

        when(authService.refreshToken(any(RefreshTokenRequest.class))).thenReturn(rotated);

        mockMvc.perform(post("/auth/refresh-token")
                        .cookie(new Cookie("refreshToken", "old-refresh-token")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("new-access-token"))
                .andExpect(jsonPath("$.refreshToken").doesNotExist())
                .andExpect(cookie().value("refreshToken", "new-refresh-token"))
                .andExpect(cookie().httpOnly("refreshToken", true));

        verify(authService).refreshToken(any(RefreshTokenRequest.class));
    }

    @Test
    void refreshTokenShouldReturn401WhenMissing() throws Exception {
        mockMvc.perform(post("/auth/refresh-token"))
                .andExpect(status().isUnauthorized());

        verify(authService, never()).refreshToken(any());
    }

    @Test
    void logoutShouldClearCookie() throws Exception {
        doNothing().when(authService).logout("refresh-token");

        mockMvc.perform(post("/auth/logout")
                        .cookie(new Cookie("refreshToken", "refresh-token")))
                .andExpect(status().isOk())
                .andExpect(content().string("Logged out successfully"))
                .andExpect(cookie().maxAge("refreshToken", 0));

        verify(authService).logout("refresh-token");
    }

    @Test
    void forgotPasswordShouldReturnGenericMessageEvenWhenAccountMissing() throws Exception {
        ForgotPasswordRequest request = new ForgotPasswordRequest("unknown@gmail.com");

        when(passwordResetService.createPasswordResetToken("unknown@gmail.com"))
                .thenThrow(new RuntimeException("User not found"));

        mockMvc.perform(post("/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(content().string("If an account exists for that email, a password reset link has been sent."));

        verify(emailService, never()).sendPasswordResetEmail(any(), any());
    }

    @Test
    void resetPasswordShouldRejectShortPassword() throws Exception {
        ResetPasswordRequest request = new ResetPasswordRequest("short");

        mockMvc.perform(post("/auth/reset-password/some-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());

        verify(passwordResetService, never()).resetPassword(any(), any());
    }

    @Test
    void resetPasswordShouldUpdatePassword() throws Exception {
        ResetPasswordRequest request = new ResetPasswordRequest("newPassword123");
        doNothing().when(passwordResetService).resetPassword("reset-token", "newPassword123");

        mockMvc.perform(post("/auth/reset-password/reset-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(content().string("Password updated successfully."));

        verify(passwordResetService).resetPassword("reset-token", "newPassword123");
    }

    @Test
    void signupShouldReturnBadRequestForInvalidInput() throws Exception {
        SignupRequest request = new SignupRequest("", "invalid-email", "123");

        mockMvc.perform(post("/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());

        verify(authService, never()).signup(any());
    }
}
