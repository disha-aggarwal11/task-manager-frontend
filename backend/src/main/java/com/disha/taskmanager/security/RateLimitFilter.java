package com.disha.taskmanager.security;

import com.disha.taskmanager.util.LogMaskUtil;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;

/**
 * Bounded token-bucket rate limiter applied per client IP address.
 *
 * Uses LRU-bounded maps so spoofed or rotating IPs cannot cause unbounded memory growth.
 * Only trusts X-Forwarded-For / X-Real-IP when app.trust-proxy-headers=true.
 *
 * Limits:
 *  - /auth/login           : 10 attempts / 15 min
 *  - /auth/signup          : 5  attempts / 15 min
 *  - /auth/forgot-password : 5  attempts / 15 min
 *  - /auth/reset-password  : 10 attempts / 15 min
 *  - /auth/refresh-token   : 30 attempts / 15 min
 *  - /files/audio (POST)   : 20 uploads  / 15 min
 *  - General API requests  : 240 requests / 1 min
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);
    private static final int MAX_BUCKETS_PER_CATEGORY = 10_000;

    @Value("${app.trust-proxy-headers:false}")
    private boolean trustProxyHeaders;

    @Value("${app.rate-limit.enabled:true}")
    private boolean enabled;

    private final Map<String, Bucket> loginBuckets = boundedMap();
    private final Map<String, Bucket> signupBuckets = boundedMap();
    private final Map<String, Bucket> forgotBuckets = boundedMap();
    private final Map<String, Bucket> resetBuckets = boundedMap();
    private final Map<String, Bucket> refreshBuckets = boundedMap();
    private final Map<String, Bucket> uploadBuckets = boundedMap();
    private final Map<String, Bucket> apiBuckets = boundedMap();

    private static Map<String, Bucket> boundedMap() {
        return Collections.synchronizedMap(new LinkedHashMap<>(256, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, Bucket> eldest) {
                return size() > MAX_BUCKETS_PER_CATEGORY;
            }
        });
    }

    private Bucket newBucket(long capacity, Duration period) {
        return Bucket.builder()
                .addLimit(Bandwidth.builder().capacity(capacity).refillGreedy(capacity, period).build())
                .build();
    }

    private Bucket getOrCreate(Map<String, Bucket> map, String key, long capacity, Duration period) {
        synchronized (map) {
            Bucket bucket = map.get(key);
            if (bucket == null) {
                bucket = newBucket(capacity, period);
                map.put(key, bucket);
            }
            return bucket;
        }
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        if (!enabled || "OPTIONS".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String path = request.getServletPath();
        if (path.startsWith("/actuator/health")) {
            filterChain.doFilter(request, response);
            return;
        }

        String ip = getClientIp(request);
        Bucket bucket;
        long retryDefaultSeconds;

        if ("/auth/login".equals(path)) {
            bucket = getOrCreate(loginBuckets, ip, 10, Duration.ofMinutes(15));
            retryDefaultSeconds = 900;
        } else if ("/auth/signup".equals(path)) {
            bucket = getOrCreate(signupBuckets, ip, 5, Duration.ofMinutes(15));
            retryDefaultSeconds = 900;
        } else if ("/auth/forgot-password".equals(path)) {
            bucket = getOrCreate(forgotBuckets, ip, 5, Duration.ofMinutes(15));
            retryDefaultSeconds = 900;
        } else if (path.startsWith("/auth/reset-password")) {
            bucket = getOrCreate(resetBuckets, ip, 10, Duration.ofMinutes(15));
            retryDefaultSeconds = 900;
        } else if ("/auth/refresh-token".equals(path)) {
            bucket = getOrCreate(refreshBuckets, ip, 30, Duration.ofMinutes(15));
            retryDefaultSeconds = 60;
        } else if ("/files/audio".equals(path) && "POST".equalsIgnoreCase(request.getMethod())) {
            bucket = getOrCreate(uploadBuckets, ip, 20, Duration.ofMinutes(15));
            retryDefaultSeconds = 60;
        } else {
            bucket = getOrCreate(apiBuckets, ip, 240, Duration.ofMinutes(1));
            retryDefaultSeconds = 60;
        }

        ConsumptionProbe probe = bucket.tryConsumeAndReturnRemaining(1);
        response.setHeader("X-RateLimit-Remaining", String.valueOf(probe.getRemainingTokens()));

        if (probe.isConsumed()) {
            filterChain.doFilter(request, response);
        } else {
            long waitSeconds = Math.max(1L, TimeUnit.NANOSECONDS.toSeconds(probe.getNanosToWaitForRefill()));
            if (waitSeconds <= 0) {
                waitSeconds = retryDefaultSeconds;
            }
            response.setHeader("Retry-After", String.valueOf(waitSeconds));
            response.setStatus(429);
            response.setContentType("application/json");
            log.warn("Rate limit exceeded for {} {} (retryAfter={}s)",
                    request.getMethod(), LogMaskUtil.maskPath(path), waitSeconds);
            response.getWriter().write(
                    "{\"message\":\"Too many requests. Please try again in " + waitSeconds + " seconds.\"}");
        }
    }

    /** Extract client IP, trusting proxy headers only when explicitly configured. */
    private String getClientIp(HttpServletRequest request) {
        if (trustProxyHeaders) {
            String xff = request.getHeader("X-Forwarded-For");
            if (xff != null && !xff.isBlank()) {
                String candidate = xff.split(",")[0].trim();
                if (!candidate.isEmpty() && candidate.length() <= 64) {
                    return candidate;
                }
            }
            String realIp = request.getHeader("X-Real-IP");
            if (realIp != null && !realIp.isBlank() && realIp.trim().length() <= 64) {
                return realIp.trim();
            }
        }
        return request.getRemoteAddr();
    }
}
