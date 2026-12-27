package com.disha.taskmanager.service;

import com.disha.taskmanager.entity.PasswordResetToken;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.PasswordResetTokenRepository;
import com.disha.taskmanager.repository.UserRepository;
import com.disha.taskmanager.util.TokenHashUtil;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@Transactional
public class PasswordResetService {

    private final PasswordResetTokenRepository tokenRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;

    public PasswordResetService(
            PasswordResetTokenRepository tokenRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            RefreshTokenService refreshTokenService
    ) {
        this.tokenRepository = tokenRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
    }

    /**
     * Generates a 256-bit cryptographically random password reset token, stores only its
     * SHA-256 hash in the database, and returns the raw token for email delivery.
     */
    public String createPasswordResetToken(String email) {
        String normalized = email != null ? email.trim().toLowerCase() : "";
        UserEntity user = userRepository.findByEmailIgnoreCase(normalized)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!user.isActiveAccount()) {
            throw new RuntimeException("User not found");
        }

        String rawToken = TokenHashUtil.generateOpaqueToken();
        String hashedToken = TokenHashUtil.sha256Hex(rawToken);

        tokenRepository.deleteByUser(user);
        tokenRepository.flush();

        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setUser(user);
        resetToken.setToken(hashedToken);
        resetToken.setExpiryDate(LocalDateTime.now().plusMinutes(15));

        tokenRepository.save(resetToken);

        return rawToken;
    }

    /**
     * Validates the raw token via its SHA-256 hash, updates the password, invalidates the
     * reset token, and revokes all active refresh tokens for the user.
     */
    public void resetPassword(String rawToken, String newPassword) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new RuntimeException("Invalid token");
        }
        String hashed = TokenHashUtil.sha256Hex(rawToken);
        PasswordResetToken resetToken = tokenRepository.findByToken(hashed)
                .orElseThrow(() -> new RuntimeException("Invalid token"));

        if (resetToken.getExpiryDate().isBefore(LocalDateTime.now())) {
            tokenRepository.delete(resetToken);
            throw new RuntimeException("Reset token expired");
        }

        UserEntity user = resetToken.getUser();
        if (!user.isActiveAccount()) {
            tokenRepository.delete(resetToken);
            throw new RuntimeException("Invalid token");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        tokenRepository.delete(resetToken);
        refreshTokenService.deleteByUser(user);
    }
}
