package com.finguard.finguard_api.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

@Component
@RequiredArgsConstructor
public class SiteSettingsSeeder implements ApplicationRunner {

    private final SiteSettingsRepository siteSettingsRepository;
    private final ObjectMapper objectMapper;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        if (siteSettingsRepository.findByTenantKey("default").isPresent()) {
            return;
        }

        List<SiteSettingsService.MarqueeCard> cards = List.of(
                new SiteSettingsService.MarqueeCard(
                        "business-growth",
                        "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1400&q=85",
                        "Room to grow",
                        "Flexible financing for your next business milestone."
                ),
                new SiteSettingsService.MarqueeCard(
                        "financial-planning",
                        "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=85",
                        "Plan with confidence",
                        "Clear information to help you make informed decisions."
                ),
                new SiteSettingsService.MarqueeCard(
                        "customer-care",
                        "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1400&q=85",
                        "Support when you need it",
                        "Our team is here to help you through every step."
                )
        );

        siteSettingsRepository.save(SiteSettings.builder()
                .tenantKey("default")
                .companyName("FinGuard")
                .phoneNumber("+254112549445")
                .whatsappNumber("+254112549445")
                .contactEmail("okemwabrian1350@gmail.com")
                .marqueeCardsJson(objectMapper.writeValueAsString(cards))
                .build());
    }
}
