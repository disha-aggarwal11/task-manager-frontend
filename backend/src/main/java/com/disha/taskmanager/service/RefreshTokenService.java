package com.disha.taskmanager.service;

import com.disha.taskmanager.entity.RefreshToken;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.RefreshTokenRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
public class RefreshTokenService {

    @Value("${jwt.refresh-expiration}")
    private Long refreshTokenDuration;

    private final RefreshTokenRepository refreshTokenRepository;

    public RefreshTokenService(RefreshTokenRepository refreshTokenRepository) {
        this.refreshTokenRepository = refreshTokenRepository;
    }

    public RefreshToken createRefreshToken(UserEntity user, boolean rememberMe) {

        Optional<RefreshToken> existingToken =
                refreshTokenRepository.findByUser(user);

        existingToken.ifPresent(refreshTokenRepository::delete);

        RefreshToken refreshToken = new RefreshToken();

        refreshToken.setUser(user);

        refreshToken.setToken(UUID.randomUUID().toString());

        long duration = rememberMe ? 30L * 24 * 60 * 60 * 1000 : refreshTokenDuration;

        refreshToken.setExpiryDate(
                Instant.now().plusMillis(duration)
        );

        return refreshTokenRepository.save(refreshToken);
    }

    public RefreshToken createRefreshToken(UserEntity user) {
        return createRefreshToken(user, false);
    }

    public Optional<RefreshToken> findByToken(String token) {

        return refreshTokenRepository.findByToken(token);
    }

    public boolean isExpired(RefreshToken token) {

        return token.getExpiryDate().isBefore(Instant.now());
    }

    @Transactional
    public void deleteByUser(UserEntity user) {

        refreshTokenRepository.deleteByUser(user);
    }

    public RefreshToken verifyExpiration(RefreshToken token) {

        if (token.getExpiryDate().isBefore(Instant.now())) {

            refreshTokenRepository.delete(token);

            throw new RuntimeException("Refresh Token Expired");
        }

        return token;
    }
}