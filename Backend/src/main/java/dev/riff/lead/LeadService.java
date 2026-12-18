package dev.riff.lead;

import dev.riff.mail.LeadMailer;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

@Service
public class LeadService {
    private final LeadRepository repository;
    private final LeadMailer mailer;

    public LeadService(LeadRepository repository, LeadMailer mailer) {
        this.repository = repository;
        this.mailer = mailer;
    }

    public LeadResponse submit(LeadRequest request, String ip) {
        // Honeypot: bots fill the hidden field — accept silently, store nothing.
        if (request.website() != null && !request.website().isBlank()) {
            return new LeadResponse(null, "received");
        }
        Lead lead = new Lead();
        lead.setName(request.name().trim());
        lead.setEmail(request.email().trim());
        lead.setPhone(request.phone() == null || request.phone().isBlank() ? null : request.phone().trim());
        lead.setProduct(request.product().trim());
        lead.setMessage(request.message().trim());
        lead.setIpHash(hashIp(ip));
        Lead saved = repository.save(lead);
        mailer.sendAsync(saved);
        return new LeadResponse(saved.getId(), "received");
    }

    private String hashIp(String ip) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(("riff:" + ip).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash).substring(0, 16);
        } catch (Exception e) {
            return null;
        }
    }
}
