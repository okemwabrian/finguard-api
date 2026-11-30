package com.finguard.finguard_api.user;

import com.finguard.finguard_api.audit.AuditLogService;
import com.finguard.finguard_api.security.JwtService;
import com.finguard.finguard_api.user.dto.LoginResponse;
import com.finguard.finguard_api.user.dto.LoginRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private AuditLogService auditLogService;

    @InjectMocks
    private AuthController controller;

    @Test
    void successfulLoginReturnsJwtAndRecordsUserActivity() {
        User user = User.builder()
                .id(25L)
                .fullName("Customer Name")
                .email("customer@example.com")
                .role(Role.USER)
                .failedLoginAttempts(0)
                .active(true)
                .build();
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(jwtService.generateToken(user)).thenReturn("jwt-token");

        var response = controller.login(new LoginRequest(user.getEmail(), "password"));

        LoginResponse body = response.getBody();
        assertEquals("jwt-token", body.token());
        assertEquals(user.getEmail(), body.email());
        verify(auditLogService).record("USER_LOGIN", "USER", user.getId(), user, "Successful email/password login");
    }
}
