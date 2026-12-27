package com.disha.taskmanager.service;

import com.disha.taskmanager.util.LogMaskUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Async("emailTaskExecutor")
    public void sendPasswordResetEmail(String to, String token) {
        try {
            String resetLink = frontendUrl + "/reset-password/" + token;
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(to);
            message.setSubject("Password Reset");
            message.setText(
                    "Click the link below to reset your password:\n\n"
                            + resetLink
                            + "\n\nThis link expires in 15 minutes.\n"
                            + "If you did not request this, you can safely ignore this email."
            );
            mailSender.send(message);
            log.info("Password reset email dispatched to {}", LogMaskUtil.maskEmail(to));
        } catch (Exception ex) {
            log.error("Failed to dispatch password reset email to {}: {}",
                    LogMaskUtil.maskEmail(to), ex.getMessage());
        }
    }
}
