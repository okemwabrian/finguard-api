package com.finguard.finguard_api.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record AiChatRequest(
        @NotBlank @Size(max = 4000) String message,
        @Size(max = 12) List<@Valid ChatTurn> history
) {
    public record ChatTurn(
            @NotBlank @Pattern(regexp = "user|model") String role,
            @NotBlank @Size(max = 4000) String content
    ) {}
}
