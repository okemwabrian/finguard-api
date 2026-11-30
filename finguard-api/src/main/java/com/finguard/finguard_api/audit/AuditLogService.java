package com.finguard.finguard_api.audit;

import com.finguard.finguard_api.user.User;
import com.finguard.finguard_api.user.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public void record(String action, String entityType, Long entityId, User actor, String details) {
        AuditLog log = AuditLog.builder()
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .performedByEmail(actor.getEmail())
                .performedByRole(Role.canonical(actor.getRole()).name())
                .details(details)
                .build();
        auditLogRepository.save(log);
    }

    public Page<AuditLog> getAllLogs(Pageable pageable) {
        return auditLogRepository.findAllByOrderByTimestampDesc(pageable);
    }

    public Page<AuditLog> getLogsForEntity(Long entityId, Pageable pageable) {
        return auditLogRepository.findByEntityIdOrderByTimestampDesc(entityId, pageable);
    }

    public List<AuditLog> getCustomerActivity(User customer, List<Long> loanIds) {
        LinkedHashMap<Long, AuditLog> activity = new LinkedHashMap<>();
        auditLogRepository.findByEntityTypeAndEntityIdOrderByTimestampAsc("USER", customer.getId())
                .forEach(log -> activity.put(log.getId(), log));
        auditLogRepository.findByPerformedByEmailIgnoreCaseOrderByTimestampAsc(customer.getEmail())
                .forEach(log -> activity.put(log.getId(), log));
        if (!loanIds.isEmpty()) {
            auditLogRepository.findByEntityTypeAndEntityIdInOrderByTimestampAsc("LOAN_APPLICATION", loanIds)
                    .forEach(log -> activity.put(log.getId(), log));
        }
        ArrayList<AuditLog> ordered = new ArrayList<>(activity.values());
        ordered.sort(Comparator.comparing(AuditLog::getTimestamp)
                .thenComparing(AuditLog::getId)
                .reversed());
        return ordered;
    }
}
