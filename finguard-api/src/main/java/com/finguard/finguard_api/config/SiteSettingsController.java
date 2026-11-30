package com.finguard.finguard_api.config;

import com.finguard.finguard_api.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class SiteSettingsController {

    private final SiteSettingsService siteSettingsService;

    @GetMapping("/api/public/site-settings")
    public ResponseEntity<SiteSettingsService.SiteSettingsResponse> getPublicSettings() {
        return ResponseEntity.ok(siteSettingsService.getDefaultSettings());
    }

    @PutMapping("/api/admin/site-settings")
    @PreAuthorize("hasRole('ADMIN')")
    @CacheEvict(value = CacheConfig.CACHE_SITE_SETTINGS, allEntries = true)
    public ResponseEntity<SiteSettingsService.SiteSettingsResponse> updateSettings(
            @Valid @RequestBody SiteSettingsService.UpdateSiteSettingsRequest request,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(siteSettingsService.updateDefaultSettings(request, admin));
    }
}
