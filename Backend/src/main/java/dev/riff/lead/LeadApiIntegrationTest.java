package dev.riff.lead;

import dev.riff.ratelimit.SlidingWindowRateLimiter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class LeadApiIntegrationTest {
    private static final String VALID = """
            {"name":"Пётр","email":"petr@example.com","phone":"+79200000000",
             "product":"Лестница","message":"Нужна лестница на второй этаж, проём 3×1.2 м.","website":""}
            """;

    @Autowired MockMvc mvc;
    @Autowired LeadRepository repository;
    @Autowired SlidingWindowRateLimiter limiter;
    @MockBean JavaMailSender mailSender;

    @BeforeEach
    void clean() {
        repository.deleteAll();
        limiter.reset();
    }

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder json(String body) {
        return post("/api/leads")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Origin", "http://localhost:3000")
                .content(body);
    }

    @Test
    void validLeadIsStoredAndNotified() throws Exception {
        mvc.perform(json(VALID))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("received"))
                .andExpect(jsonPath("$.id").isNumber());
        assertThat(repository.count()).isEqualTo(1);
        verify(mailSender, timeout(3000)).send(any(SimpleMailMessage.class));
    }

    @Test
    void invalidEmailIsRejected() throws Exception {
        mvc.perform(json(VALID.replace("petr@example.com", "not-an-email")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation"))
                .andExpect(jsonPath("$.fields.email").exists());
        assertThat(repository.count()).isZero();
    }

    @Test
    void honeypotIsAcceptedSilentlyWithoutStorage() throws Exception {
        mvc.perform(json(VALID.replace("\"website\":\"\"", "\"website\":\"http://spam.bot\"")))
                .andExpect(status().isCreated());
        assertThat(repository.count()).isZero();
        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void sixthRequestWithinWindowIsRateLimited() throws Exception {
        for (int i = 0; i < 5; i++) {
            mvc.perform(json(VALID)).andExpect(status().isCreated());
        }
        mvc.perform(json(VALID))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").value("rate_limited"))
                .andExpect(jsonPath("$.retryAfterSeconds").isNumber());
    }

    @Test
    void oversizedBodyIsRejected() throws Exception {
        String huge = VALID.replace("Нужна лестница на второй этаж, проём 3×1.2 м.", "x".repeat(9000));
        mvc.perform(json(huge)).andExpect(status().isPayloadTooLarge());
        assertThat(repository.count()).isZero();
    }

    @Test
    void foreignOriginIsForbidden() throws Exception {
        mvc.perform(post("/api/leads")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Origin", "https://evil.example")
                        .content(VALID))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminListRequiresToken() throws Exception {
        mvc.perform(json(VALID)).andExpect(status().isCreated());
        mvc.perform(get("/api/admin/leads")).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/leads").header("X-Admin-Token", "wrong"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/leads").header("X-Admin-Token", "test-admin-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].product").value("Лестница"));
    }
}
