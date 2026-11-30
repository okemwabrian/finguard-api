package com.finguard.finguard_api.user;

import com.finguard.finguard_api.audit.AuditLogService;
import com.finguard.finguard_api.security.JwtService;
import com.finguard.finguard_api.user.dto.LoginResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GoogleAuthControllerTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private GoogleIdTokenVerifier googleIdTokenVerifier;

    @Mock
    private AuditLogService auditLogService;

    private GoogleAuthController controller;

    @BeforeEach
    void setUp() {
        controller = new GoogleAuthController(userRepository, passwordEncoder, jwtService, googleIdTokenVerifier, auditLogService);
        ReflectionTestUtils.setField(controller, "googleClientId", "client-123");
    }

    @Test
    void successfulGoogleLoginReturnsTheStandardLoginResponse() {
        User user = User.builder()
                .id(42L)
                .email("borrower@example.com")
                .fullName("Borrower Example")
                .role(Role.BORROWER)
                .phone("555-0100")
                .nationalId("N-42")
                .mustChangePassword(false)
                .active(true)
                .build();
        when(googleIdTokenVerifier.verify("id-token", "client-123"))
                .thenReturn(new GoogleIdTokenVerifier.GoogleIdentity(user.getEmail(), user.getFullName()));
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(jwtService.generateToken(user)).thenReturn("jwt-value");

        ResponseEntity<?> response = controller.googleLogin(Map.of("credential", "id-token"));

        assertEquals(HttpStatus.OK, response.getStatusCode());
        LoginResponse body = assertInstanceOf(LoginResponse.class, response.getBody());
        assertEquals("jwt-value", body.token());
        assertEquals(user.getEmail(), body.email());
        assertEquals(user.getFullName(), body.fullName());
        assertEquals(Role.USER, body.role());
        assertEquals(user.getPhone(), body.phone());
        assertEquals(user.getNationalId(), body.nationalId());
        assertFalse(body.mustChangePassword());
        verify(auditLogService).record("USER_LOGIN", "USER", user.getId(), user, "Successful Google login");
    }

    @Test
    void firstGoogleLoginCreatesCanonicalUserAccount() {
        when(googleIdTokenVerifier.verify("id-token", "client-123"))
                .thenReturn(new GoogleIdTokenVerifier.GoogleIdentity("new@example.com", "New Borrower"));
        when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenReturn("encoded-random-password");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.generateToken(any(User.class))).thenReturn("new-jwt");

        ResponseEntity<?> response = controller.googleLogin(Map.of("credential", "id-token"));

        LoginResponse body = assertInstanceOf(LoginResponse.class, response.getBody());
        assertEquals(Role.USER, body.role());
        assertFalse(body.mustChangePassword());
        verify(userRepository).save(argThat(user ->
                user.getRole() == Role.USER
                        && user.isActive()
                        && !user.isMustChangePassword()
                        && user.getEmail().equals("new@example.com")
        ));
    }

    @Test
    void suspendedAccountHasDistinctError() {
        User suspended = User.builder()
                .email("borrower@example.com")
                .fullName("Borrower")
                .role(Role.BORROWER)
                .active(false)
                .build();
        when(googleIdTokenVerifier.verify("id-token", "client-123"))
                .thenReturn(new GoogleIdTokenVerifier.GoogleIdentity(suspended.getEmail(), suspended.getFullName()));
        when(userRepository.findByEmail(suspended.getEmail())).thenReturn(Optional.of(suspended));

        ResponseEntity<?> response = controller.googleLogin(Map.of("credential", "id-token"));

        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertEquals("ACCOUNT_SUSPENDED", ((Map<?, ?>) response.getBody()).get("code"));
        verify(jwtService, never()).generateToken(any(User.class));
    }

    @Test
    void missingCredentialAndRejectedTokenUseDifferentErrorCodes() {
        ResponseEntity<?> missing = controller.googleLogin(Map.of());
        assertEquals(HttpStatus.BAD_REQUEST, missing.getStatusCode());
        assertEquals("GOOGLE_CREDENTIAL_MISSING", ((Map<?, ?>) missing.getBody()).get("code"));

        when(googleIdTokenVerifier.verify("bad-token", "client-123"))
                .thenThrow(new GoogleIdTokenVerifier.VerificationException(
                        HttpStatus.UNAUTHORIZED, "GOOGLE_TOKEN_INVALID", "Invalid token"));

        ResponseEntity<?> invalid = controller.googleLogin(Map.of("credential", "bad-token"));
        assertEquals(HttpStatus.UNAUTHORIZED, invalid.getStatusCode());
        assertEquals("GOOGLE_TOKEN_INVALID", ((Map<?, ?>) invalid.getBody()).get("code"));
        verify(userRepository, never()).save(any(User.class));
    }
}
