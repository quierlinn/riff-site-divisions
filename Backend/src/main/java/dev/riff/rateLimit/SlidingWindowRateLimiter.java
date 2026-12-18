package dev.riff.ratelimit;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class SlidingWindowRateLimiter {
    private final Map<String, Deque<Long>> hits = new ConcurrentHashMap<>();

    public boolean allow(String key, int limit, Duration window) {
        long now = Instant.now().toEpochMilli();
        long cutoff = now - window.toMillis();
        Deque<Long> queue = hits.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (queue) {
            while (!queue.isEmpty() && queue.peekFirst() < cutoff) queue.pollFirst();
            if (queue.size() >= limit) return false;
            queue.addLast(now);
            return true;
        }
    }

    public long retryAfterSeconds(String key, Duration window) {
        Deque<Long> queue = hits.get(key);
        if (queue == null || queue.isEmpty()) return window.toSeconds();
        synchronized (queue) {
            long oldest = queue.peekFirst();
            return Math.max(1, (oldest + window.toMillis() - Instant.now().toEpochMilli()) / 1000);
        }
    }

    public void reset() {
        hits.clear();
    }

    @Scheduled(fixedDelay = 60_000)
    public void purge() {
        long cutoff = Instant.now().toEpochMilli() - Duration.ofHours(1).toMillis();
        hits.entrySet().removeIf(e -> {
            Deque<Long> q = e.getValue();
            synchronized (q) {
                while (!q.isEmpty() && q.peekFirst() < cutoff) q.pollFirst();
                return q.isEmpty();
            }
        });
    }
}
