package com.finguard.finguard_api.user.dto;

public record CreateBorrowerResponse(
        CustomerProfileResponse user,
        String temporaryPassword
) {}
