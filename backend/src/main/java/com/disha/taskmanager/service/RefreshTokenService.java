package com.disha.taskmanager.service;

import com.disha.taskmanager.entity.RefreshToken;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.RefreshTokenRepository;
import com.disha.taskmanager.util.TokenHashUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

@Service
public class RefreshTokenService {

    private static final long REMEMBER_ME_DURATION_MS = Duration.ofDays(30).toMillis();

    @Value("${jwt.refresh-expiration}")
    private Long refreshTokenDuration;

    private final RefreshTokenRepository refreshTokenRepository;

    public RefreshTokenService(RefreshTokenRepository refreshTokenRepository) {
        this.refreshTokenRepository = refreshTokenRepository;
    }

    /**
     * Creates a new cryptographically random refresh token, stores ONLY its SHA-256 hash
     * in the database, and returns a detached-token carrier whose {@code token} field holds
     * the raw value to send to the client in an HttpOnly cookie.
     */
    @Transactional
    public RefreshToken createRefreshToken(UserEntity user, boolean rememberMe) {
        refreshTokenRepository.findByUser(user)
                .ifPresent(existing -> {
                    refreshTokenRepository.delete(existing);
                    refreshTokenRepository.flush();
                });

        String rawToken = TokenHashUtil.generateOpaqueToken();
        String hashedToken = TokenHashUtil.sha256Hex(rawToken);

        RefreshToken entity = new RefreshToken();
        entity.setUser(user);
        entity.setToken(hashedToken);
        long duration = rememberMe ? REMEMBER_ME_DURATION_MS : refreshTokenDuration;
        Instant expiry = Instant.now().plusMillis(duration);
        entity.setExpiryDate(expiry);

        RefreshToken saved = refreshTokenRepository.save(entity);
        return new RefreshToken(saved.getId(), rawToken, saved.getExpiryDate(), saved.getUser());
    }

    public RefreshToken createRefreshToken(UserEntity user) {
        return createRefreshToken(user, false);
    }

    /** Looks up a refresh token by hashing the incoming raw token value. */
    public Optional<RefreshToken> findByToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return Optional.empty();
        }
        String hashed = TokenHashUtil.sha256Hex(rawToken);
        return refreshTokenRepository.findByToken(hashed);
    }

    public boolean isExpired(RefreshToken token) {
        return token.getExpiryDate().isBefore(Instant.now());
    }

    @Transactional
    public void deleteByUser(UserEntity user) {
        refreshTokenRepository.deleteByUser(user);
    }

    @Transactional
    public RefreshToken verifyExpiration(RefreshToken token) {
        if (token.getExpiryDate().isBefore(Instant.now())) {
            refreshTokenRepository.delete(token);
            throw new RuntimeException("Refresh Token Expired");
        }
        return token;
    }

    /**
     * Rotates an existing valid refresh token in place so replay of the previous token fails.
     * Preserves whether the original token used remember-me longevity.
     */
    @Transactional
    public RefreshToken rotateRefreshToken(RefreshToken existing) {
        long remainingMs = Duration.between(Instant.now(), existing.getExpiryDate()).toMillis();
        boolean preserveRememberMe = remainingMs > refreshTokenDuration;
        return createRefreshToken(existing.getUser(), preserveRememberMe);
    }
}
