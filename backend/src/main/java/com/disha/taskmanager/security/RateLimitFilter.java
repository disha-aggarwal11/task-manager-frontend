package com.disha.taskmanager.security;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Token-bucket rate limiter applied per IP address.
 *
 * Limits:
 *  - /auth/login   : 10 attempts per 15 minutes  (brute-force protection)
 *  - /auth/signup  : 5  attempts per 15 minutes  (account-farming protection)
 *  - /auth/forgot-password : 5 per 15 minutes    (email-flood protection)
 *  - All other /auth/** : 30 per 15 minutes       (general auth rate cap)
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    // Separate bucket maps per endpoint category
    private final Map<String, Bucket> loginBuckets    = new ConcurrentHashMap<>();
    private final Map<String, Bucket> signupBuckets   = new ConcurrentHashMap<>();
    private final Map<String, Bucket> forgotBuckets   = new ConcurrentHashMap<>();
    private final Map<String, Bucket> generalBuckets  = new ConcurrentHashMap<>();

    private static final Set<String> RATE_LIMITED_PATHS = Set.of(
            "/auth/login", "/auth/signup", "/auth/forgot-password",
            "/auth/reset-password", "/auth/refresh-token"
    );

    private Bucket loginBucket()   { return Bucket.builder().addLimit(Bandwidth.builder().capacity(10).refillGreedy(10, Duration.ofMinutes(15)).build()).build(); }
    private Bucket signupBucket()  { return Bucket.builder().addLimit(Bandwidth.builder().capacity(5).refillGreedy(5, Duration.ofMinutes(15)).build()).build();  }
    private Bucket forgotBucket()  { return Bucket.builder().addLimit(Bandwidth.builder().capacity(5).refillGreedy(5, Duration.ofMinutes(15)).build()).build();  }
    private Bucket generalBucket() { return Bucket.builder().addLimit(Bandwidth.builder().capacity(30).refillGreedy(30, Duration.ofMinutes(15)).build()).build(); }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getServletPath();

        // Only rate-limit auth endpoints
        boolean isRateLimited = RATE_LIMITED_PATHS.stream().anyMatch(path::startsWith);
        if (!isRateLimited) {
            filterChain.doFilter(request, response);
            return;
        }

        String ip = getClientIp(request);

        Bucket bucket = switch (path) {
            case "/auth/login"           -> loginBuckets.computeIfAbsent(ip, k -> loginBucket());
            case "/auth/signup"          -> signupBuckets.computeIfAbsent(ip, k -> signupBucket());
            case "/auth/forgot-password" -> forgotBuckets.computeIfAbsent(ip, k -> forgotBucket());
            default                      -> generalBuckets.computeIfAbsent(ip, k -> generalBucket());
        };

        if (bucket.tryConsume(1)) {
            filterChain.doFilter(request, response);
        } else {
            response.setStatus(429);
            response.setContentType("application/json");
            response.getWriter().write("{\"message\":\"Too many requests. Please wait 15 minutes and try again.\"}");
        }
    }

    /** Extract real client IP, respecting reverse-proxy headers. */
    private String getClientIp(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return xff.split(",")[0].trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) return realIp.trim();
        return request.getRemoteAddr();
    }
}
