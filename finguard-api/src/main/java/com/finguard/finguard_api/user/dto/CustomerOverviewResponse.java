package com.finguard.finguard_api.user.dto;

import com.finguard.finguard_api.loan.dto.LoanResponse;

import java.util.List;

public record CustomerOverviewResponse(
        CustomerProfileResponse user,
        List<LoanResponse> loans,
        List<CustomerActivityResponse> activity
) {}
