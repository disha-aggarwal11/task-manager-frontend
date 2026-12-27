package com.disha.taskmanager.service;

import com.disha.taskmanager.entity.RefreshToken;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.RefreshTokenRepository;
import com.disha.taskmanager.util.TokenHashUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @InjectMocks
    private RefreshTokenService refreshTokenService;

    @BeforeEach
    void setup() {
        ReflectionTestUtils.setField(refreshTokenService, "refreshTokenDuration", 86400000L);
    }

    @Test
    void shouldLookupRefreshTokenBySha256Hash() {
        String raw = "sample-raw-refresh-token";
        String hashed = TokenHashUtil.sha256Hex(raw);
        RefreshToken token = new RefreshToken();
        token.setToken(hashed);

        when(refreshTokenRepository.findByToken(hashed)).thenReturn(Optional.of(token));

        Optional<RefreshToken> result = refreshTokenService.findByToken(raw);

        assertTrue(result.isPresent());
        assertEquals(hashed, result.get().getToken());
        verify(refreshTokenRepository).findByToken(hashed);
    }

    @Test
    void shouldReturnEmptyWhenTokenDoesNotExist() {
        String hashed = TokenHashUtil.sha256Hex("wrong-token");
        when(refreshTokenRepository.findByToken(hashed)).thenReturn(Optional.empty());

        Optional<RefreshToken> result = refreshTokenService.findByToken("wrong-token");

        assertTrue(result.isEmpty());
        verify(refreshTokenRepository).findByToken(hashed);
    }

    @Test
    void shouldStoreOnlyHashAndReturnRawToken() {
        UserEntity user = new UserEntity();
        user.setId(1L);
        user.setEmail("kiara@gmail.com");

        when(refreshTokenRepository.findByUser(user)).thenReturn(Optional.empty());
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        RefreshToken returned = refreshTokenService.createRefreshToken(user);

        ArgumentCaptor<RefreshToken> captor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(captor.capture());
        RefreshToken saved = captor.getValue();

        assertEquals(user, saved.getUser());
        assertNotNull(returned.getToken());
        assertNotEquals(returned.getToken(), saved.getToken());
        assertEquals(TokenHashUtil.sha256Hex(returned.getToken()), saved.getToken());
        assertNotNull(saved.getExpiryDate());
    }

    @Test
    void shouldDeleteAndFlushExistingRefreshTokenBeforeCreatingNewOne() {
        UserEntity user = new UserEntity();
        RefreshToken oldToken = new RefreshToken();

        when(refreshTokenRepository.findByUser(user)).thenReturn(Optional.of(oldToken));
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        refreshTokenService.createRefreshToken(user);

        verify(refreshTokenRepository).delete(oldToken);
        verify(refreshTokenRepository).flush();
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void shouldRotateRefreshToken() {
        UserEntity user = new UserEntity();
        user.setId(1L);
        RefreshToken existing = new RefreshToken(1L, "old-hash", Instant.now().plusSeconds(3600), user);

        when(refreshTokenRepository.findByUser(user)).thenReturn(Optional.of(existing));
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        RefreshToken rotated = refreshTokenService.rotateRefreshToken(existing);

        assertNotNull(rotated.getToken());
        assertNotEquals("old-hash", rotated.getToken());
        verify(refreshTokenRepository).delete(existing);
        verify(refreshTokenRepository).flush();
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void shouldReturnTokenWhenNotExpired() {
        RefreshToken token = new RefreshToken();
        token.setExpiryDate(Instant.now().plusSeconds(3600));

        RefreshToken result = refreshTokenService.verifyExpiration(token);

        assertEquals(token, result);
        verify(refreshTokenRepository, never()).delete(any());
    }

    @Test
    void shouldDeleteExpiredTokenAndThrowException() {
        RefreshToken token = new RefreshToken();
        token.setExpiryDate(Instant.now().minusSeconds(60));

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> refreshTokenService.verifyExpiration(token)
        );

        assertEquals("Refresh Token Expired", exception.getMessage());
        verify(refreshTokenRepository).delete(token);
    }

    @Test
    void shouldDeleteRefreshTokenByUser() {
        UserEntity user = new UserEntity();
        user.setId(1L);

        refreshTokenService.deleteByUser(user);

        verify(refreshTokenRepository).deleteByUser(user);
    }
}
