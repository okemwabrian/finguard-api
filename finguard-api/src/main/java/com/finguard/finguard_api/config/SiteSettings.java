package com.finguard.finguard_api.config;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "site_settings", uniqueConstraints = {
        @UniqueConstraint(name = "uk_site_settings_tenant_key", columnNames = "tenant_key")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SiteSettings {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Builder.Default
    @Column(name = "tenant_key", nullable = false, length = 100)
    private String tenantKey = "default";

    @Builder.Default
    @Column(nullable = false, length = 120)
    private String companyName = "FinGuard";

    @Builder.Default
    @Column(nullable = false, length = 40)
    private String phoneNumber = "+254112549445";

    @Builder.Default
    @Column(nullable = false, length = 40)
    private String whatsappNumber = "+254112549445";

    @Builder.Default
    @Column(nullable = false, length = 255)
    private String contactEmail = "okemwabrian1350@gmail.com";

    @Builder.Default
    @Column(nullable = false, columnDefinition = "text")
    private String marqueeCardsJson = "[]";

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
