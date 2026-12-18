package dev.riff.mail;

import dev.riff.config.RiffProperties;
import dev.riff.lead.Lead;
import dev.riff.lead.LeadRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

@Component
public class LeadMailer {
    private static final Logger log = LoggerFactory.getLogger(LeadMailer.class);

    private final JavaMailSender sender;
    private final LeadRepository repository;
    private final RiffProperties props;

    public LeadMailer(JavaMailSender sender, LeadRepository repository, RiffProperties props) {
        this.sender = sender;
        this.repository = repository;
        this.props = props;
    }

    @Async("mailExecutor")
    public void sendAsync(Lead lead) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(props.mail().from());
        message.setTo(props.mail().to());
        message.setSubject("RIFF — заявка: " + lead.getProduct());
        message.setText("""
                Новая заявка с сайта RIFF (#%d)

                Имя: %s
                Email: %s
                Телефон: %s
                Изделие: %s

                Сообщение:
                %s

                Принято: %s
                """.formatted(
                lead.getId(), lead.getName(), lead.getEmail(),
                lead.getPhone() == null ? "—" : lead.getPhone(),
                lead.getProduct(), lead.getMessage(), lead.getCreatedAt()));
        try {
            sender.send(message);
            lead.setNotified(true);
            repository.save(lead);
        } catch (Exception e) {
            // Lead is already persisted; notification can be retried from the admin list.
            log.warn("Mail notification failed for lead {}: {}", lead.getId(), e.getMessage());
        }
    }
}
