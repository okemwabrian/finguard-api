package com.finguard.finguard_api.ai;

import com.finguard.finguard_api.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
@PreAuthorize("hasAnyRole('USER', 'STAFF', 'ADMIN')")
@RequiredArgsConstructor
public class AiChatController {

    private final GeminiChatService geminiChatService;

    @GetMapping("/status")
    public ResponseEntity<AiStatusResponse> getStatus() {
        return ResponseEntity.ok(geminiChatService.getStatus());
    }

    @PostMapping("/chat")
    public ResponseEntity<AiChatResponse> ask(
            @Valid @RequestBody AiChatRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(geminiChatService.ask(request, user.getId()));
    }
}
