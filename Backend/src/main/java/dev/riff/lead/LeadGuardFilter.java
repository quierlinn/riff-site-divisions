package dev.riff.lead;

import dev.riff.config.RiffProperties;
import dev.riff.ratelimit.SlidingWindowRateLimiter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class LeadGuardFilter extends OncePerRequestFilter {
    private static final int MAX_BODY_BYTES = 8192;

    private final RiffProperties props;
    private final SlidingWindowRateLimiter limiter;

    public LeadGuardFilter(RiffProperties props, SlidingWindowRateLimiter limiter) {
        this.props = props;
        this.limiter = limiter;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"/api/leads".equals(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("Cache-Control", "no-store");

        if (request.getContentLengthLong() > MAX_BODY_BYTES) {
            write(response, 413, "{\"error\":\"payload_too_large\"}");
            return;
        }
        String origin = request.getHeader("Origin");
        if (origin != null && !props.cors().allowedOrigins().contains(origin)) {
            write(response, 403, "{\"error\":\"origin_forbidden\"}");
            return;
        }
        String key = request.getRemoteAddr();
        if (!limiter.allow(key, props.rate().limit(), props.rate().window())) {
            long retry = limiter.retryAfterSeconds(key, props.rate().window());
            response.setHeader("Retry-After", String.valueOf(retry));
            write(response, 429, "{\"error\":\"rate_limited\",\"retryAfterSeconds\":" + retry + "}");
            return;
        }
        chain.doFilter(request, response);
    }

    private void write(HttpServletResponse response, int status, String body) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write(body);
    }
}
