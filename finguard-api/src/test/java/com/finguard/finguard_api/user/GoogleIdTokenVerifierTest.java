package com.finguard.finguard_api.user;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GoogleIdTokenVerifierTest {

    @Mock
    private GoogleTokenInfoClient tokenInfoClient;

    private GoogleIdTokenVerifier verifier;

    @BeforeEach
    void setUp() {
        verifier = new GoogleIdTokenVerifier(tokenInfoClient, new ObjectMapper());
    }

    @Test
    void verifiesAudienceIssuerExpiryAndVerifiedEmail() {
        when(tokenInfoClient.getTokenInfo("valid-token"))
                .thenReturn(payload("client-123", "true", Instant.now().plusSeconds(120).getEpochSecond()));

        GoogleIdTokenVerifier.GoogleIdentity identity = verifier.verify("valid-token", "client-123");

        assertEquals("borrower@example.com", identity.email());
        assertEquals("Borrower Example", identity.name());
    }

    @Test
    void rejectsWrongAudienceWithDistinctError() {
        when(tokenInfoClient.getTokenInfo("wrong-audience"))
                .thenReturn(payload("another-client", "true", Instant.now().plusSeconds(120).getEpochSecond()));

        GoogleIdTokenVerifier.VerificationException error = assertThrows(
                GoogleIdTokenVerifier.VerificationException.class,
                () -> verifier.verify("wrong-audience", "client-123")
        );

        assertEquals("GOOGLE_AUDIENCE_MISMATCH", error.code());
    }

    @Test
    void rejectsExpiredCredentialWithDistinctError() {
        when(tokenInfoClient.getTokenInfo("expired-token"))
                .thenReturn(payload("client-123", "true", Instant.now().minusSeconds(1).getEpochSecond()));

        GoogleIdTokenVerifier.VerificationException error = assertThrows(
                GoogleIdTokenVerifier.VerificationException.class,
                () -> verifier.verify("expired-token", "client-123")
        );

        assertEquals("GOOGLE_TOKEN_EXPIRED", error.code());
    }

    @Test
    void rejectsUnverifiedEmailWithDistinctError() {
        when(tokenInfoClient.getTokenInfo("unverified"))
                .thenReturn(payload("client-123", "false", Instant.now().plusSeconds(120).getEpochSecond()));

        GoogleIdTokenVerifier.VerificationException error = assertThrows(
                GoogleIdTokenVerifier.VerificationException.class,
                () -> verifier.verify("unverified", "client-123")
        );

        assertEquals("GOOGLE_EMAIL_NOT_VERIFIED", error.code());
    }

    @Test
    void rejectsMissingClientConfigurationWithoutCallingGoogle() {
        GoogleIdTokenVerifier.VerificationException error = assertThrows(
                GoogleIdTokenVerifier.VerificationException.class,
                () -> verifier.verify("token", " ")
        );

        assertEquals("GOOGLE_CLIENT_ID_NOT_CONFIGURED", error.code());
    }

    private String payload(String audience, String verified, long expiration) {
        return """
                {
                  "iss": "https://accounts.google.com",
                  "aud": "%s",
                  "exp": "%d",
                  "sub": "google-subject",
                  "email": "borrower@example.com",
                  "email_verified": "%s",
                  "name": "Borrower Example"
                }
                """.formatted(audience, expiration, verified);
    }
}
