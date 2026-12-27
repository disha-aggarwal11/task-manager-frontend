package com.disha.taskmanager.security;

import com.disha.taskmanager.entity.UserEntity;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;

@Service
public class JwtService {

    private static final String TOKEN_TYPE_CLAIM = "typ";
    private static final String ACCESS_TOKEN_TYPE = "access";
    private static final int MIN_SECRET_BYTES = 32;
    private static final long CLOCK_SKEW_SECONDS = 30L;

    @Value("${jwt.secret}")
    private String secretKey;

    @Value("${jwt.expiration}")
    private long jwtExpiration;

    @Value("${jwt.issuer:task-manager}")
    private String issuer = "task-manager";

    @PostConstruct
    void validateConfig() {
        if (secretKey == null || secretKey.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "jwt.secret must be at least " + MIN_SECRET_BYTES + " bytes (256 bits) long for HS256.");
        }
        if (jwtExpiration <= 0) {
            throw new IllegalStateException("jwt.expiration must be a positive duration in milliseconds.");
        }
    }

    public String generateToken(UserEntity user) {
        Map<String, Object> claims = new HashMap<>();
        String roleName = (user.getRole() != null) ? user.getRole().name() : "EMPLOYEE";
        claims.put("role", roleName);
        claims.put(TOKEN_TYPE_CLAIM, ACCESS_TOKEN_TYPE);
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .issuer(effectiveIssuer())
                .claims(claims)
                .subject(user.getEmail())
                .issuedAt(new Date(now))
                .expiration(new Date(now + jwtExpiration))
                .signWith(getSigningKey(), Jwts.SIG.HS256)
                .compact();
    }

    public String extractEmail(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public String extractRole(String token) {
        return extractClaim(token, claims -> claims.get("role", String.class));
    }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        Claims claims = extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    public boolean isTokenValid(String token, UserEntity user) {
        if (user == null || user.getEmail() == null) {
            return false;
        }
        Claims claims = extractAllClaims(token);
        String email = claims.getSubject();
        String tokenType = claims.get(TOKEN_TYPE_CLAIM, String.class);
        Date expiration = claims.getExpiration();
        return email != null
                && email.equalsIgnoreCase(user.getEmail())
                && ACCESS_TOKEN_TYPE.equals(tokenType)
                && expiration != null
                && expiration.after(new Date());
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .requireIssuer(effectiveIssuer())
                .clockSkewSeconds(CLOCK_SKEW_SECONDS)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
    }

    private String effectiveIssuer() {
        return (issuer == null || issuer.isBlank()) ? "task-manager" : issuer;
    }

    public String generateAccessToken(UserEntity user) {
        return generateToken(user);
    }
}
