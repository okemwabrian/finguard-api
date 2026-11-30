package com.finguard.finguard_api.user.dto;

import com.finguard.finguard_api.audit.AuditLog;

import java.time.LocalDateTime;

public record CustomerActivityResponse(
        Long id,
        String action,
        String entityType,
        Long entityId,
        String performedByEmail,
        String performedByRole,
        String details,
        LocalDateTime timestamp
) {
    public static CustomerActivityResponse from(AuditLog log) {
        return new CustomerActivityResponse(
                log.getId(),
                log.getAction(),
                log.getEntityType(),
                log.getEntityId(),
                log.getPerformedByEmail(),
                log.getPerformedByRole(),
                log.getDetails(),
                log.getTimestamp()
        );
    }
}
