package com.finguard.finguard_api.user.dto;

import com.finguard.finguard_api.user.Role;
import com.finguard.finguard_api.user.User;

import java.time.LocalDateTime;

public record CustomerProfileResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String nationalId,
        Role role,
        boolean active,
        LocalDateTime createdAt
) {
    public static CustomerProfileResponse from(User user) {
        return new CustomerProfileResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getNationalId(),
                Role.canonical(user.getRole()),
                user.isActive(),
                user.getCreatedAt()
        );
    }
}
