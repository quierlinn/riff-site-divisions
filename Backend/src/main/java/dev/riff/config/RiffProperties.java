package dev.riff.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;
import java.util.List;

@ConfigurationProperties(prefix = "riff")
public record RiffProperties(Cors cors, Mail mail, Admin admin, Rate rate) {
    public record Cors(List<String> allowedOrigins) {}
    public record Mail(String to, String from) {}
    public record Admin(String token) {}
    public record Rate(int limit, Duration window) {}
}
