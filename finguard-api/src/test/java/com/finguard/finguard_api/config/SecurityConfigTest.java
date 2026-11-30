package com.finguard.finguard_api.config;

import com.finguard.finguard_api.security.JwtAuthenticationFilter;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.cors.CorsConfiguration;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

class SecurityConfigTest {

    @Test
    void corsAllowsLocalAndProductionFrontendOriginsAndRequiredMethods() {
        SecurityConfig config = new SecurityConfig(mock(JwtAuthenticationFilter.class));
        ReflectionTestUtils.setField(config, "allowedOrigins", "https://configured.example");
        ReflectionTestUtils.setField(config, "frontendUrl", "https://frontend.example");

        CorsConfiguration cors = config.corsConfigurationSource()
                .getCorsConfiguration(new MockHttpServletRequest("GET", "/"));

        assertNotNull(cors);
        assertTrue(cors.getAllowedOriginPatterns().contains("http://localhost:5173"));
        assertTrue(cors.getAllowedOriginPatterns().contains("http://127.0.0.1:5173"));
        assertTrue(cors.getAllowedOriginPatterns().contains("https://*.vercel.app"));
        assertTrue(cors.getAllowedOriginPatterns().contains("https://configured.example"));
        assertTrue(cors.getAllowedOriginPatterns().contains("https://frontend.example"));
        assertTrue(cors.getAllowedMethods().containsAll(
                java.util.List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
        ));
    }
}
