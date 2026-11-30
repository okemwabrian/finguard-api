package com.finguard.finguard_api.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

public record UpdateCustomerRequest(
        @Size(max = 120) String fullName,
        @Email @Size(max = 255) String email,
        @Size(max = 30) String phone,
        @Size(max = 50) String nationalId,
        Boolean active
) {
    public boolean hasChanges() {
        return fullName != null || email != null || phone != null || nationalId != null || active != null;
    }
}
