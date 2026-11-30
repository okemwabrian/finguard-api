package com.finguard.finguard_api.config;

import com.finguard.finguard_api.audit.AuditLogService;
import com.finguard.finguard_api.user.Role;
import com.finguard.finguard_api.user.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SiteSettingsServiceTest {

    @Mock
    private SiteSettingsRepository siteSettingsRepository;

    @Mock
    private AuditLogService auditLogService;

    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    @Test
    void updateSavesContactAndCardSettingsAndRecordsAudit() {
        User admin = User.builder().id(1L).email("admin@example.com").role(Role.ADMIN).build();
        SiteSettings settings = SiteSettings.builder().id(7L).tenantKey("default").marqueeCardsJson("[]").build();
        var card = new SiteSettingsService.MarqueeCard(
                "community",
                "https://example.com/image.jpg",
                "Community",
                "Support for local goals."
        );
        when(siteSettingsRepository.findByTenantKey("default")).thenReturn(Optional.of(settings));
        when(siteSettingsRepository.save(any(SiteSettings.class))).thenAnswer(invocation -> invocation.getArgument(0));

        SiteSettingsService service = new SiteSettingsService(siteSettingsRepository, auditLogService, objectMapper);
        SiteSettingsService.SiteSettingsResponse response = service.updateDefaultSettings(
                new SiteSettingsService.UpdateSiteSettingsRequest(
                        "FinGuard Kenya",
                        "+254700000000",
                        "+254711111111",
                        "help@example.com",
                        List.of(card)
                ),
                admin
        );

        assertEquals("FinGuard Kenya", response.companyName());
        assertEquals("+254700000000", response.phoneNumber());
        assertEquals("+254711111111", response.whatsappNumber());
        assertEquals("help@example.com", response.contactEmail());
        assertEquals(List.of(card), response.marqueeCards());
        verify(auditLogService).record(
                eq("SITE_SETTINGS_UPDATED"),
                eq("SITE_SETTINGS"),
                eq(7L),
                eq(admin),
                contains("marquee cards")
        );
    }

    @Test
    void updateRejectsMoreThanEightCardsBeforeSaving() {
        SiteSettings settings = SiteSettings.builder().id(7L).tenantKey("default").marqueeCardsJson("[]").build();
        when(siteSettingsRepository.findByTenantKey("default")).thenReturn(Optional.of(settings));
        List<SiteSettingsService.MarqueeCard> cards = java.util.stream.IntStream.range(0, 9)
                .mapToObj(index -> new SiteSettingsService.MarqueeCard(
                        "card-" + index,
                        "https://example.com/" + index + ".jpg",
                        "Card",
                        "Subtitle"
                ))
                .toList();
        SiteSettingsService service = new SiteSettingsService(siteSettingsRepository, auditLogService, objectMapper);

        assertThrows(IllegalArgumentException.class, () -> service.updateDefaultSettings(
                new SiteSettingsService.UpdateSiteSettingsRequest(null, null, null, null, cards),
                User.builder().id(1L).email("admin@example.com").role(Role.ADMIN).build()
        ));
        verify(siteSettingsRepository, never()).save(any(SiteSettings.class));
        verify(auditLogService, never()).record(anyString(), anyString(), anyLong(), any(User.class), anyString());
    }
}
