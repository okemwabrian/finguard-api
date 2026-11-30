package com.finguard.finguard_api.ai;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

class GeminiChatServiceTest {

    @Test
    void reportsMissingConfigurationAndReturnsAServiceUnavailableError() {
        GeminiChatService service = new GeminiChatService(
                JsonMapper.builder().build(),
                "",
                "gemini-2.5-flash"
        );

        assertFalse(service.getStatus().configured());
        assertEquals("Google Gemini", service.getStatus().provider());
        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> service.ask(new AiChatRequest("What is a budget?", List.of()), 12L)
        );
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, error.getStatusCode());
        assertEquals("Gemini is not configured. Set GEMINI_API_KEY on the API server.", error.getReason());
    }
}
