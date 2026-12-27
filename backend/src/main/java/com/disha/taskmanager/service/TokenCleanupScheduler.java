package com.disha.taskmanager.service;

import com.disha.taskmanager.repository.PasswordResetTokenRepository;
import com.disha.taskmanager.repository.RefreshTokenRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;

/**
 * Periodically removes expired refresh tokens and password reset tokens
 * so auth tables remain bounded and queries stay fast.
 */
@Component
public class TokenCleanupScheduler {

    private static final Logger log = LoggerFactory.getLogger(TokenCleanupScheduler.class);

    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;

    public TokenCleanupScheduler(RefreshTokenRepository refreshTokenRepository,
                                 PasswordResetTokenRepository passwordResetTokenRepository) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
    }

    @Scheduled(cron = "${app.cleanup.tokens-cron:0 0 * * * *}")
    @Transactional
    public void purgeExpiredTokens() {
        try {
            int deletedRefresh = refreshTokenRepository.deleteByExpiryDateBefore(Instant.now());
            int deletedReset = passwordResetTokenRepository.deleteByExpiryDateBefore(LocalDateTime.now());
            if (deletedRefresh > 0 || deletedReset > 0) {
                log.info("Purged expired tokens: refresh={}, passwordReset={}", deletedRefresh, deletedReset);
            }
        } catch (Exception ex) {
            log.error("Failed to purge expired tokens", ex);
        }
    }
}
