package com.finguard.finguard_api.ai;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

@Service
@Slf4j
public class GeminiChatService {

    private static final String SYSTEM_INSTRUCTION = """
            You are FinGuard's helpful general-purpose assistant. Answer questions across everyday topics,
            education, writing, science, culture, and finance in a clear, respectful way. Do not claim to see
            private FinGuard account data unless the user included it in this chat. For high-stakes financial,
            legal, or medical questions, provide general information and encourage qualified advice. Never
            request passwords, one-time codes, or payment credentials.
            """;
    private static final int MAX_REQUESTS_PER_MINUTE = 10;
    private static final long RATE_WINDOW_MILLIS = 60_000L;

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;
    private final Map<Long, ConcurrentLinkedDeque<Long>> requestTimes = new ConcurrentHashMap<>();

    public GeminiChatService(
            ObjectMapper objectMapper,
            @Value("${gemini.api.key:}") String apiKey,
            @Value("${gemini.api.model:gemini-2.5-flash}") String model
    ) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey;
        this.model = model;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(30));
        this.restClient = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com")
                .requestFactory(factory)
                .build();
    }

    public AiChatResponse ask(AiChatRequest request, Long userId) {
        if (!isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Gemini is not configured. Set GEMINI_API_KEY on the API server."
            );
        }
        checkRateLimit(userId);

        List<Map<String, Object>> contents = new ArrayList<>();
        if (request.history() != null) {
            for (AiChatRequest.ChatTurn turn : request.history()) {
                contents.add(Map.of(
                        "role", turn.role(),
                        "parts", List.of(Map.of("text", turn.content()))
                ));
            }
        }
        contents.add(Map.of(
                "role", "user",
                "parts", List.of(Map.of("text", request.message().trim()))
        ));

        Map<String, Object> payload = Map.of(
                "systemInstruction", Map.of(
                        "parts", List.of(Map.of("text", SYSTEM_INSTRUCTION))
                ),
                "contents", contents,
                "generationConfig", Map.of(
                        "temperature", 0.7,
                        "maxOutputTokens", 900
                )
        );

        try {
            String rawResponse = restClient.post()
                    .uri("/v1beta/models/{model}:generateContent", model)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(String.class);
            if (rawResponse == null || rawResponse.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Gemini returned no answer.");
            }
            JsonNode root = objectMapper.readTree(rawResponse);
            JsonNode candidates = root.path("candidates");
            if (!candidates.isArray() || candidates.size() == 0) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Gemini returned no answer.");
            }
            JsonNode parts = candidates.get(0).path("content").path("parts");
            if (!parts.isArray() || parts.size() == 0) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Gemini returned no answer.");
            }
            String answer = parts.get(0).path("text").asText("");
            if (answer.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Gemini returned an empty answer.");
            }
            return new AiChatResponse(answer.trim());
        } catch (ResourceAccessException ex) {
            log.warn("Gemini request timed out or could not connect: {}", ex.getMessage());
            throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT, "Gemini is taking too long to respond. Please try again.");
        } catch (RestClientResponseException ex) {
            log.warn("Gemini returned HTTP {} for a chat request.", ex.getStatusCode().value());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Gemini request failed (HTTP " + ex.getStatusCode().value() + ").");
        } catch (RestClientException ex) {
            log.warn("Gemini chat request failed: {}", ex.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Gemini could not complete the request.");
        } catch (JacksonException ex) {
            log.error("Gemini returned an unreadable chat response.", ex);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Gemini returned an unreadable response.");
        }
    }

    public AiStatusResponse getStatus() {
        return new AiStatusResponse("Google Gemini", model, isConfigured());
    }

    private boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    private void checkRateLimit(Long userId) {
        long now = System.currentTimeMillis();
        ConcurrentLinkedDeque<Long> times = requestTimes.computeIfAbsent(userId, ignored -> new ConcurrentLinkedDeque<>());
        synchronized (times) {
            while (!times.isEmpty() && now - times.peekFirst() >= RATE_WINDOW_MILLIS) {
                times.pollFirst();
            }
            if (times.size() >= MAX_REQUESTS_PER_MINUTE) {
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "You have reached the assistant request limit. Please try again in a minute."
                );
            }
            times.addLast(now);
        }
    }
}
