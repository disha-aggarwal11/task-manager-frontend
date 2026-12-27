package com.disha.taskmanager.service;

import com.disha.taskmanager.entity.PasswordResetToken;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.PasswordResetTokenRepository;
import com.disha.taskmanager.repository.UserRepository;
import com.disha.taskmanager.util.TokenHashUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

    @Mock
    private PasswordResetTokenRepository tokenRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private RefreshTokenService refreshTokenService;

    @InjectMocks
    private PasswordResetService passwordResetService;

    @Test
    void createPasswordResetTokenShouldStoreHashAndReturnRawToken() {
        UserEntity user = new UserEntity();
        user.setId(1L);
        user.setEmail("kiara@gmail.com");
        user.setActive(true);

        when(userRepository.findByEmailIgnoreCase("kiara@gmail.com")).thenReturn(Optional.of(user));
        when(tokenRepository.save(any(PasswordResetToken.class))).thenAnswer(inv -> inv.getArgument(0));

        String rawToken = passwordResetService.createPasswordResetToken("kiara@gmail.com");

        assertNotNull(rawToken);
        ArgumentCaptor<PasswordResetToken> captor = ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(tokenRepository).save(captor.capture());

        PasswordResetToken saved = captor.getValue();
        assertEquals(user, saved.getUser());
        assertNotEquals(rawToken, saved.getToken());
        assertEquals(TokenHashUtil.sha256Hex(rawToken), saved.getToken());
        assertNotNull(saved.getExpiryDate());

        verify(tokenRepository).deleteByUser(user);
        verify(tokenRepository).flush();
    }

    @Test
    void createPasswordResetTokenShouldThrowWhenUserNotFound() {
        when(userRepository.findByEmailIgnoreCase("unknown@gmail.com")).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(
                RuntimeException.class,
                () -> passwordResetService.createPasswordResetToken("unknown@gmail.com")
        );

        assertEquals("User not found", ex.getMessage());
        verify(tokenRepository, never()).save(any());
        verify(tokenRepository, never()).deleteByUser(any());
    }

    @Test
    void resetPasswordShouldUpdatePasswordAndRevokeRefreshTokens() {
        UserEntity user = new UserEntity();
        user.setActive(true);
        user.setPassword("oldPassword");

        String raw = "reset-token-123";
        String hashed = TokenHashUtil.sha256Hex(raw);
        PasswordResetToken token = new PasswordResetToken();
        token.setToken(hashed);
        token.setUser(user);
        token.setExpiryDate(LocalDateTime.now().plusMinutes(15));

        when(tokenRepository.findByToken(hashed)).thenReturn(Optional.of(token));
        when(passwordEncoder.encode("newPassword123")).thenReturn("encodedPassword");

        passwordResetService.resetPassword(raw, "newPassword123");

        assertEquals("encodedPassword", user.getPassword());
        verify(userRepository).save(user);
        verify(tokenRepository).delete(token);
        verify(refreshTokenService).deleteByUser(user);
    }

    @Test
    void resetPasswordShouldThrowWhenTokenInvalid() {
        String hashed = TokenHashUtil.sha256Hex("wrong-token");
        when(tokenRepository.findByToken(hashed)).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(
                RuntimeException.class,
                () -> passwordResetService.resetPassword("wrong-token", "password123")
        );

        assertEquals("Invalid token", ex.getMessage());
        verify(userRepository, never()).save(any());
        verify(tokenRepository, never()).delete(any());
    }

    @Test
    void resetPasswordShouldThrowWhenTokenExpired() {
        UserEntity user = new UserEntity();
        String raw = "expired-token";
        String hashed = TokenHashUtil.sha256Hex(raw);
        PasswordResetToken token = new PasswordResetToken();
        token.setUser(user);
        token.setExpiryDate(LocalDateTime.now().minusMinutes(5));

        when(tokenRepository.findByToken(hashed)).thenReturn(Optional.of(token));

        RuntimeException ex = assertThrows(
                RuntimeException.class,
                () -> passwordResetService.resetPassword(raw, "password123")
        );

        assertEquals("Reset token expired", ex.getMessage());
        verify(tokenRepository).delete(token);
        verify(userRepository, never()).save(any());
    }
}
