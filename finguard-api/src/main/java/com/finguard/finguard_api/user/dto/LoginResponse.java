package com.finguard.finguard_api.user.dto;

import com.finguard.finguard_api.user.Role;
import com.finguard.finguard_api.user.User;

public record LoginResponse(
        String token,
        String email,
        String fullName,
        Role role,
        boolean mustChangePassword,
        String phone,
        String nationalId
) {
    public LoginResponse(String token, String email, String fullName, Role role, boolean mustChangePassword) {
        this(token, email, fullName, role, mustChangePassword, null, null);
    }

    public static LoginResponse from(String token, User user) {
        return new LoginResponse(
                token,
                user.getEmail(),
                user.getFullName(),
                Role.canonical(user.getRole()),
                user.isMustChangePassword(),
                user.getPhone(),
                user.getNationalId()
        );
    }
}
