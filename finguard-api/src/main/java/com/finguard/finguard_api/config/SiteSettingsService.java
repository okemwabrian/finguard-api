package com.finguard.finguard_api.config;

import com.finguard.finguard_api.audit.AuditLogService;
import com.finguard.finguard_api.user.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class SiteSettingsService {

    private static final String DEFAULT_TENANT = "default";
    private static final int MAX_CARDS = 8;
    private static final int MAX_IMAGE_VALUE_LENGTH = 400_000;

    private final SiteSettingsRepository siteSettingsRepository;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    @Cacheable(value = CacheConfig.CACHE_SITE_SETTINGS, key = "'default'")
    @Transactional(readOnly = true)
    public SiteSettingsResponse getDefaultSettings() {
        SiteSettings settings = siteSettingsRepository.findByTenantKey(DEFAULT_TENANT)
                .orElseThrow(() -> new IllegalStateException("Default public site settings have not been seeded."));
        return toResponse(settings);
    }

    @Transactional
    public SiteSettingsResponse updateDefaultSettings(UpdateSiteSettingsRequest request, User admin) {
        SiteSettings settings = siteSettingsRepository.findByTenantKey(DEFAULT_TENANT)
                .orElseThrow(() -> new IllegalStateException("Default public site settings have not been seeded."));
        if (!request.hasChanges()) {
            throw new IllegalArgumentException("Provide at least one public site setting to update.");
        }

        Set<String> changed = new HashSet<>();
        if (request.companyName() != null) {
            settings.setCompanyName(requiredTrimmed(request.companyName(), "Company name"));
            changed.add("company name");
        }
        if (request.phoneNumber() != null) {
            settings.setPhoneNumber(requiredTrimmed(request.phoneNumber(), "Phone number"));
            changed.add("phone number");
        }
        if (request.whatsappNumber() != null) {
            settings.setWhatsappNumber(requiredTrimmed(request.whatsappNumber(), "WhatsApp number"));
            changed.add("WhatsApp number");
        }
        if (request.contactEmail() != null) {
            settings.setContactEmail(requiredTrimmed(request.contactEmail(), "Contact email"));
            changed.add("contact email");
        }
        if (request.marqueeCards() != null) {
            validateCards(request.marqueeCards());
            try {
                settings.setMarqueeCardsJson(objectMapper.writeValueAsString(request.marqueeCards()));
            } catch (JacksonException ex) {
                throw new IllegalStateException("Could not save the public site image cards.", ex);
            }
            changed.add("marquee cards");
        }

        SiteSettings saved = siteSettingsRepository.save(settings);
        auditLogService.record(
                "SITE_SETTINGS_UPDATED",
                "SITE_SETTINGS",
                saved.getId(),
                admin,
                "Updated " + String.join(", ", changed)
        );
        return toResponse(saved);
    }

    private SiteSettingsResponse toResponse(SiteSettings settings) {
        try {
            List<MarqueeCard> cards = objectMapper.readValue(
                    settings.getMarqueeCardsJson(),
                    new TypeReference<>() {}
            );
            return new SiteSettingsResponse(
                    settings.getTenantKey(),
                    settings.getCompanyName(),
                    settings.getPhoneNumber(),
                    settings.getWhatsappNumber(),
                    settings.getContactEmail(),
                    cards,
                    settings.getUpdatedAt()
            );
        } catch (JacksonException ex) {
            throw new IllegalStateException("Stored public site image cards could not be read.", ex);
        }
    }

    private void validateCards(List<MarqueeCard> cards) {
        if (cards.size() > MAX_CARDS) {
            throw new IllegalArgumentException("A maximum of 8 public site image cards is allowed.");
        }
        Set<String> ids = new HashSet<>();
        for (MarqueeCard card : cards) {
            if (!ids.add(card.id().trim())) {
                throw new IllegalArgumentException("Each public site image card must have a unique ID.");
            }
            String image = card.imageUrl();
            if (image.length() > MAX_IMAGE_VALUE_LENGTH) {
                throw new IllegalArgumentException("Each image must be no larger than 400 KB.");
            }
            if (!image.startsWith("https://")
                    && !image.startsWith("http://")
                    && !image.startsWith("data:image/webp;base64,")
                    && !image.startsWith("data:image/jpeg;base64,")
                    && !image.startsWith("data:image/png;base64,")) {
                throw new IllegalArgumentException("Images must use an HTTPS/HTTP URL or a supported image data URL.");
            }
        }
    }

    private String requiredTrimmed(String value, String label) {
        String trimmed = value.trim();
        if (trimmed.isEmpty()) {
            throw new IllegalArgumentException(label + " cannot be blank.");
        }
        return trimmed;
    }

    public record MarqueeCard(
            @NotBlank @Size(max = 80) String id,
            @NotBlank @Size(max = MAX_IMAGE_VALUE_LENGTH)
            @Pattern(regexp = "^(https?://\\S+|data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+)$")
            String imageUrl,
            @Size(max = 150) String title,
            @Size(max = 300) String subtitle
    ) {}

    public record SiteSettingsResponse(
            String tenantKey,
            String companyName,
            String phoneNumber,
            String whatsappNumber,
            String contactEmail,
            List<MarqueeCard> marqueeCards,
            java.time.LocalDateTime updatedAt
    ) {}

    public record UpdateSiteSettingsRequest(
            @Size(max = 120) String companyName,
            @Size(max = 40) String phoneNumber,
            @Size(max = 40) String whatsappNumber,
            @Email @Size(max = 255) String contactEmail,
            @Size(max = MAX_CARDS) List<@NotNull @Valid MarqueeCard> marqueeCards
    ) {
        public boolean hasChanges() {
            return companyName != null || phoneNumber != null || whatsappNumber != null
                    || contactEmail != null || marqueeCards != null;
        }
    }
}
