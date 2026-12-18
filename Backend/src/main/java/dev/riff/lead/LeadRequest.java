package dev.riff.lead;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LeadRequest(
        @NotBlank @Size(max = 80) String name,
        @NotBlank @Email @Size(max = 120) String email,
        @Size(max = 30) String phone,
        @NotBlank @Size(max = 60) String product,
        @NotBlank @Size(max = 2000) String message,
        @Size(max = 120) String website
) {}
