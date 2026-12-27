package com.disha.taskmanager.security;

import com.disha.taskmanager.util.LogMaskUtil;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Attaches a correlation ID (X-Request-Id) to every request/response and SLF4J MDC,
 * and logs structured HTTP completion entries without leaking sensitive path tokens.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestCorrelationFilter extends OncePerRequestFilter {

    public static final String REQUEST_ID_HEADER = "X-Request-Id";
    public static final String MDC_KEY = "requestId";

    private static final Logger log = LoggerFactory.getLogger(RequestCorrelationFilter.class);
    private static final Pattern SAFE_REQUEST_ID = Pattern.compile("^[a-zA-Z0-9\\-_]{8,64}$");

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        String incoming = request.getHeader(REQUEST_ID_HEADER);
        String requestId = (incoming != null && SAFE_REQUEST_ID.matcher(incoming.trim()).matches())
                ? incoming.trim()
                : UUID.randomUUID().toString();

        long startNanos = System.nanoTime();
        MDC.put(MDC_KEY, requestId);
        response.setHeader(REQUEST_ID_HEADER, requestId);

        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = (System.nanoTime() - startNanos) / 1_000_000L;
            String path = LogMaskUtil.maskPath(request.getRequestURI());
            int status = response.getStatus();

            if (!path.startsWith("/actuator/health")) {
                if (status >= 500) {
                    log.error("HTTP {} {} -> {} ({}ms)", request.getMethod(), path, status, durationMs);
                } else if (status >= 400) {
                    log.warn("HTTP {} {} -> {} ({}ms)", request.getMethod(), path, status, durationMs);
                } else {
                    log.info("HTTP {} {} -> {} ({}ms)", request.getMethod(), path, status, durationMs);
                }
            }

            MDC.remove(MDC_KEY);
        }
    }
}
