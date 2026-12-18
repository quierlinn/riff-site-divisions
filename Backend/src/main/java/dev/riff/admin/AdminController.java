package dev.riff.admin;

import dev.riff.config.RiffProperties;
import dev.riff.lead.Lead;
import dev.riff.lead.LeadRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final LeadRepository repository;
    private final RiffProperties props;

    public AdminController(LeadRepository repository, RiffProperties props) {
        this.repository = repository;
        this.props = props;
    }

    public record AdminLead(Long id, Instant createdAt, String name, String email, String phone,
                            String product, String message, boolean notified, String ipHash) {}

    @GetMapping("/leads")
    public ResponseEntity<?> leads(@RequestHeader(value = "X-Admin-Token", required = false) String token) {
        String expected = props.admin().token();
        if (expected == null || expected.isBlank()) {
            return ResponseEntity.status(503).body(Map.of("error", "admin_disabled"));
        }
        if (token == null || !MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8))) {
            return ResponseEntity.status(403).body(Map.of("error", "forbidden"));
        }
        List<AdminLead> leads = repository.findTop100ByOrderByIdDesc().stream()
                .map(l -> new AdminLead(l.getId(), l.getCreatedAt(), l.getName(), l.getEmail(), l.getPhone(),
                        l.getProduct(), l.getMessage(), l.isNotified(), l.getIpHash()))
                .toList();
        return ResponseEntity.ok()
                .header("Cache-Control", "no-store")
                .body(leads);
    }
}
