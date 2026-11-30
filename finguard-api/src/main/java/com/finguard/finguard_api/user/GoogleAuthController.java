package com.finguard.finguard_api.user;

import com.finguard.finguard_api.audit.AuditLogService;
import com.finguard.finguard_api.security.JwtService;
import com.finguard.finguard_api.user.dto.LoginResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Slf4j
public class GoogleAuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final GoogleIdTokenVerifier googleIdTokenVerifier;
    private final AuditLogService auditLogService;

    @Value("${google.client-id:}")
    private String googleClientId;

    @PostMapping("/google")
    public ResponseEntity<?> googleLogin(@RequestBody(required = false) Map<String, String> body) {
        String idToken = body == null ? null : body.get("credential");
        if (idToken == null || idToken.isBlank()) {
            idToken = body == null ? null : body.get("idToken");
        }
        if (idToken == null || idToken.isBlank()) {
            idToken = body == null ? null : body.get("id_token");
        }
        if (idToken == null || idToken.isBlank()) {
            return error(HttpStatus.BAD_REQUEST, "GOOGLE_CREDENTIAL_MISSING", "Missing Google credential.");
        }

        try {
            GoogleIdTokenVerifier.GoogleIdentity identity =
                    googleIdTokenVerifier.verify(idToken, googleClientId);
            User user = userRepository.findByEmail(identity.email()).orElseGet(() -> userRepository.save(
                    User.builder()
                            .fullName(identity.name())
                            .email(identity.email())
                            .password(passwordEncoder.encode(UUID.randomUUID().toString()))
                            .role(Role.USER)
                            .mustChangePassword(false)
                            .active(true)
                            .build()
            ));

            if (!user.isActive()) {
                return error(HttpStatus.FORBIDDEN, "ACCOUNT_SUSPENDED", "This account has been suspended.");
            }

            auditLogService.record("USER_LOGIN", "USER", user.getId(), user, "Successful Google login");
            return ResponseEntity.ok(LoginResponse.from(jwtService.generateToken(user), user));
        } catch (GoogleIdTokenVerifier.VerificationException ex) {
            log.warn("Google credential verification failed ({}): {}", ex.code(), ex.getMessage());
            return error(ex.status(), ex.code(), ex.getMessage());
        }
    }

    private ResponseEntity<Map<String, String>> error(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(Map.of("code", code, "error", message));
    }
}
