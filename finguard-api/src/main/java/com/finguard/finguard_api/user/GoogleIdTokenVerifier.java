package com.finguard.finguard_api.user;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;

@Service
public class GoogleIdTokenVerifier {

    private final GoogleTokenInfoClient googleTokenInfoClient;
    private final ObjectMapper objectMapper;

    public GoogleIdTokenVerifier(GoogleTokenInfoClient googleTokenInfoClient, ObjectMapper objectMapper) {
        this.googleTokenInfoClient = googleTokenInfoClient;
        this.objectMapper = objectMapper;
    }

    public GoogleIdentity verify(String idToken, String expectedClientId) {
        if (expectedClientId == null || expectedClientId.isBlank()
                || "PASTE_YOUR_CLIENT_ID".equals(expectedClientId)) {
            throw new VerificationException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "GOOGLE_CLIENT_ID_NOT_CONFIGURED",
                    "Google sign-in is not configured."
            );
        }

        final String body;
        try {
            body = googleTokenInfoClient.getTokenInfo(idToken);
        } catch (RestClientResponseException ex) {
            if (ex.getStatusCode().is4xxClientError()) {
                throw invalidToken();
            }
            throw verificationUnavailable();
        } catch (RestClientException ex) {
            throw verificationUnavailable();
        }

        final JsonNode payload;
        try {
            payload = objectMapper.readTree(body);
        } catch (Exception ex) {
            throw invalidToken();
        }
        if (payload == null || !payload.isObject()) {
            throw invalidToken();
        }

        String issuer = payload.path("iss").asText();
        if (!"accounts.google.com".equals(issuer) && !"https://accounts.google.com".equals(issuer)) {
            throw invalidToken();
        }
        if (!expectedClientId.equals(payload.path("aud").asText())) {
            throw new VerificationException(
                    HttpStatus.UNAUTHORIZED,
                    "GOOGLE_AUDIENCE_MISMATCH",
                    "Google credential was issued for a different client."
            );
        }

        long expiration;
        try {
            expiration = Long.parseLong(payload.path("exp").asText());
        } catch (NumberFormatException ex) {
            throw new VerificationException(
                    HttpStatus.UNAUTHORIZED,
                    "GOOGLE_EXPIRATION_MISSING",
                    "Google credential is missing a valid expiration time."
            );
        }
        if (expiration <= Instant.now().getEpochSecond()) {
            throw new VerificationException(
                    HttpStatus.UNAUTHORIZED,
                    "GOOGLE_TOKEN_EXPIRED",
                    "Google credential has expired."
            );
        }

        String email = payload.path("email").asText();
        if (!email.contains("@") || !"true".equalsIgnoreCase(payload.path("email_verified").asText())) {
            throw new VerificationException(
                    HttpStatus.UNAUTHORIZED,
                    "GOOGLE_EMAIL_NOT_VERIFIED",
                    "A verified Google email address is required."
            );
        }

        String subject = payload.path("sub").asText();
        if (subject.isBlank()) {
            throw invalidToken();
        }

        String name = payload.path("name").asText();
        if (name.isBlank()) {
            name = email.substring(0, email.indexOf('@'));
        }
        return new GoogleIdentity(email, name);
    }

    private VerificationException verificationUnavailable() {
        return new VerificationException(
                HttpStatus.BAD_GATEWAY,
                "GOOGLE_VERIFICATION_UNAVAILABLE",
                "Google sign-in verification is temporarily unavailable."
        );
    }

    private VerificationException invalidToken() {
        return new VerificationException(
                HttpStatus.UNAUTHORIZED,
                "GOOGLE_TOKEN_INVALID",
                "Google credential is invalid or expired."
        );
    }

    public record GoogleIdentity(String email, String name) {}

    public static class VerificationException extends RuntimeException {
        private final HttpStatus status;
        private final String code;

        public VerificationException(HttpStatus status, String code, String message) {
            super(message);
            this.status = status;
            this.code = code;
        }

        public HttpStatus status() {
            return status;
        }

        public String code() {
            return code;
        }
    }
}
