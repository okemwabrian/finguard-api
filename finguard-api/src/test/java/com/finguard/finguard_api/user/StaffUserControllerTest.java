package com.finguard.finguard_api.user;

import com.finguard.finguard_api.audit.AuditLogService;
import com.finguard.finguard_api.loan.LoanRepository;
import com.finguard.finguard_api.user.dto.CreateBorrowerRequest;
import com.finguard.finguard_api.user.dto.CustomerProfileResponse;
import com.finguard.finguard_api.user.dto.UpdateCustomerRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StaffUserControllerTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private LoanRepository loanRepository;

    @Mock
    private AuditLogService auditLogService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private StaffUserController controller;

    @Test
    void staffCanCorrectCustomerDetailsAndTheCorrectionIsAudited() {
        User staff = User.builder().id(10L).email("staff@example.com").role(Role.STAFF).build();
        User customer = User.builder()
                .id(20L)
                .fullName("Existing Name")
                .email("customer@example.com")
                .role(Role.USER)
                .active(true)
                .build();
        when(userRepository.findById(20L)).thenReturn(Optional.of(customer));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = controller.updateCustomer(
                20L,
                new UpdateCustomerRequest("Corrected Name", null, "+254700000000", null, null),
                staff
        );

        CustomerProfileResponse profile = response.getBody();
        assertNotNull(profile);
        assertEquals("Corrected Name", profile.fullName());
        assertEquals("+254700000000", profile.phone());
        verify(auditLogService).record(
                eq("CUSTOMER_DETAILS_CORRECTED"),
                eq("USER"),
                eq(20L),
                eq(staff),
                contains("fullName changed")
        );
    }

    @Test
    void staffCannotEditAnotherStaffAccount() {
        User staff = User.builder().id(10L).email("staff@example.com").role(Role.STAFF).build();
        User anotherStaff = User.builder()
                .id(20L)
                .fullName("Staff Member")
                .email("other-staff@example.com")
                .role(Role.STAFF)
                .active(true)
                .build();
        when(userRepository.findById(20L)).thenReturn(Optional.of(anotherStaff));

        assertThrows(AccessDeniedException.class, () -> controller.updateCustomer(
                20L,
                new UpdateCustomerRequest("Corrected Name", null, null, null, null),
                staff
        ));
        verify(userRepository, never()).save(any(User.class));
        verify(auditLogService, never()).record(anyString(), anyString(), anyLong(), any(User.class), anyString());
    }

    @Test
    void staffCanCreateBorrowerWithGeneratedOneTimePasswordAndAuditEvent() {
        User staff = User.builder().id(10L).email("staff@example.com").role(Role.STAFF).build();
        when(userRepository.existsByEmailIgnoreCase("new.customer@example.com")).thenReturn(false);
        when(passwordEncoder.encode(anyString())).thenReturn("bcrypt-hash");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(42L);
            return saved;
        });

        var response = controller.createBorrower(
                new CreateBorrowerRequest("  New Customer ", "New.Customer@Example.com", "+254700000000", null, null),
                staff
        );

        assertEquals(201, response.getStatusCode().value());
        assertNotNull(response.getBody());
        assertEquals("new.customer@example.com", response.getBody().user().email());
        assertEquals(Role.USER, response.getBody().user().role());
        assertNotNull(response.getBody().temporaryPassword());
        assertTrue(response.getBody().temporaryPassword().length() >= 24);

        var captor = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertEquals("bcrypt-hash", captor.getValue().getPassword());
        assertTrue(captor.getValue().isMustChangePassword());
        assertTrue(captor.getValue().isActive());
        verify(passwordEncoder).encode(response.getBody().temporaryPassword());
        verify(auditLogService).record(
                eq("CUSTOMER_ACCOUNT_CREATED"),
                eq("USER"),
                eq(42L),
                eq(staff),
                contains("new.customer@example.com")
        );
    }
}
