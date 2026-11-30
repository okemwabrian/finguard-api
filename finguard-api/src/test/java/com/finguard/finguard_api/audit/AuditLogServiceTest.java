package com.finguard.finguard_api.audit;

import com.finguard.finguard_api.user.Role;
import com.finguard.finguard_api.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuditLogServiceTest {

    @Mock
    private AuditLogRepository auditLogRepository;

    @InjectMocks
    private AuditLogService auditLogService;

    private User auditor;

    @BeforeEach
    void setUp() {
        auditor = User.builder()
                .id(5L)
                .email("auditor@finguard.com")
                .role(Role.AUDITOR)
                .build();
    }

    @Test
    void shouldRecordAuditLogSuccessfully() {
        auditLogService.record("LOAN_CREATED", "LOAN_APPLICATION", 10L, auditor, "Loan 10 created");

        verify(auditLogRepository, times(1)).save(any(AuditLog.class));
    }

    @Test
    void shouldReturnPagedAuditLogs() {
        AuditLog log1 = AuditLog.builder().id(1L).action("LOAN_CREATED").entityId(10L).build();
        AuditLog log2 = AuditLog.builder().id(2L).action("LOAN_UNDER_REVIEW").entityId(10L).build();
        Page<AuditLog> page = new PageImpl<>(List.of(log1, log2));
        Pageable pageable = PageRequest.of(0, 10);

        when(auditLogRepository.findAllByOrderByTimestampDesc(pageable)).thenReturn(page);

        Page<AuditLog> result = auditLogService.getAllLogs(pageable);

        assertNotNull(result);
        assertEquals(2, result.getContent().size());
        verify(auditLogRepository, times(1)).findAllByOrderByTimestampDesc(pageable);
    }

    @Test
    void customerActivityIncludesUserAndLoanEventsOnceInNewestFirstOrder() {
        User customer = User.builder().id(20L).email("customer@example.com").role(Role.USER).build();
        AuditLog login = activity(1L, "USER_LOGIN", "USER", 20L, 1);
        AuditLog profileEdit = activity(2L, "PROFILE_UPDATED", "USER", 20L, 2);
        AuditLog approval = activity(3L, "LOAN_APPROVED", "LOAN_APPLICATION", 55L, 3);
        AuditLog disbursement = activity(4L, "LOAN_DISBURSED", "LOAN_APPLICATION", 55L, 4);

        when(auditLogRepository.findByEntityTypeAndEntityIdOrderByTimestampAsc("USER", 20L))
                .thenReturn(List.of(login, profileEdit));
        when(auditLogRepository.findByPerformedByEmailIgnoreCaseOrderByTimestampAsc(customer.getEmail()))
                .thenReturn(List.of(login));
        when(auditLogRepository.findByEntityTypeAndEntityIdInOrderByTimestampAsc("LOAN_APPLICATION", List.of(55L)))
                .thenReturn(List.of(approval, disbursement));

        List<AuditLog> activity = auditLogService.getCustomerActivity(customer, List.of(55L));

        assertEquals(List.of(4L, 3L, 2L, 1L), activity.stream().map(AuditLog::getId).toList());
    }

    private AuditLog activity(Long id, String action, String entityType, Long entityId, int minute) {
        return AuditLog.builder()
                .id(id)
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .timestamp(LocalDateTime.of(2026, 1, 1, 0, minute))
                .build();
    }
}
