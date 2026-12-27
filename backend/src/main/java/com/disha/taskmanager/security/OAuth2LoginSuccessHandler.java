package com.disha.taskmanager.security;

import com.disha.taskmanager.entity.Organisation;
import com.disha.taskmanager.entity.RefreshToken;
import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.OrganisationRepository;
import com.disha.taskmanager.repository.UserRepository;
import com.disha.taskmanager.service.RefreshTokenService;
import com.disha.taskmanager.util.CookieUtil;
import com.disha.taskmanager.util.LogMaskUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.security.SecureRandom;
import java.util.UUID;

@Component
public class OAuth2LoginSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private static final Logger log = LoggerFactory.getLogger(OAuth2LoginSuccessHandler.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final UserRepository repository;
    private final OrganisationRepository organisationRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    @Value("${app.bootstrap-md-email:}")
    private String bootstrapMdEmail;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${app.cookie.same-site:Lax}")
    private String cookieSameSite;

    public OAuth2LoginSuccessHandler(
            UserRepository repository,
            OrganisationRepository organisationRepository,
            PasswordEncoder passwordEncoder,
            RefreshTokenService refreshTokenService
    ) {
        this.repository = repository;
        this.organisationRepository = organisationRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
    }

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) throws IOException, ServletException {

        OAuth2User oauthUser = (OAuth2User) authentication.getPrincipal();

        String rawEmail = oauthUser.getAttribute("email");
        Boolean emailVerified = oauthUser.getAttribute("email_verified");

        if (rawEmail == null || rawEmail.isBlank() || Boolean.FALSE.equals(emailVerified)) {
            log.warn("Rejected OAuth2 login with missing or unverified email");
            response.sendRedirect(frontendUrl + "/login?error=oauth_failed");
            return;
        }

        String email = rawEmail.trim().toLowerCase();
        String rawName = oauthUser.getAttribute("name");
        String displayName = (rawName != null && !rawName.isBlank())
                ? rawName.trim()
                : email.split("@")[0];

        UserEntity user = repository.findByEmailIgnoreCase(email)
                .orElseGet(() -> createOAuthUser(email, displayName));

        if (!user.isActiveAccount()) {
            log.warn("Rejected OAuth2 login for deactivated account: {}", LogMaskUtil.maskEmail(email));
            response.sendRedirect(frontendUrl + "/login?error=account_disabled");
            return;
        }

        // Auto-heal missing organisation for legacy OAuth users
        if (user.getOrganisation() == null) {
            Organisation personal = createPersonalOrg(user.getUsername());
            user.setOrganisation(personal);
            user = repository.save(user);
        }

        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user, false);
        CookieUtil.addRefreshTokenCookie(response, refreshToken.getToken(), false, cookieSecure, cookieSameSite);

        log.info("OAuth2 login success for {}", LogMaskUtil.maskEmail(email));

        // Do NOT pass accessToken or PII in URL query string; the frontend exchanges the HttpOnly cookie
        response.sendRedirect(frontendUrl + "/oauth-success");
    }

    private UserEntity createOAuthUser(String email, String displayName) {
        UserEntity newUser = new UserEntity();
        newUser.setEmail(email);
        newUser.setUsername(displayName.length() > 100 ? displayName.substring(0, 100) : displayName);
        newUser.setPassword(passwordEncoder.encode(UUID.randomUUID().toString() + UUID.randomUUID()));

        boolean isBootstrapMd = bootstrapMdEmail != null
                && !bootstrapMdEmail.isBlank()
                && bootstrapMdEmail.trim().equalsIgnoreCase(email);
        newUser.setRole(isBootstrapMd ? Role.MD : Role.EMPLOYEE);
        newUser.setActive(true);
        newUser.setOrganisation(createPersonalOrg(newUser.getUsername()));

        return repository.save(newUser);
    }

    private Organisation createPersonalOrg(String username) {
        String name = username + "'s Workspace";
        String prefix = name.toUpperCase().replaceAll("[^A-Z0-9]", "");
        prefix = prefix.length() >= 4 ? prefix.substring(0, 4) : (prefix.isEmpty() ? "WORK" : prefix);
        for (int i = 0; i < 20; i++) {
            StringBuilder sb = new StringBuilder(prefix).append("-");
            for (int j = 0; j < 4; j++) {
                sb.append(CODE_CHARS.charAt(SECURE_RANDOM.nextInt(CODE_CHARS.length())));
            }
            String code = sb.toString();
            if (!organisationRepository.existsByJoinCodeIgnoreCase(code)) {
                return organisationRepository.save(new Organisation(name, code));
            }
        }
        StringBuilder fallback = new StringBuilder();
        for (int i = 0; i < 8; i++) {
            fallback.append(CODE_CHARS.charAt(SECURE_RANDOM.nextInt(CODE_CHARS.length())));
        }
        return organisationRepository.save(new Organisation(name, fallback.toString()));
    }
}
