package com.finguard.finguard_api.user;

import com.finguard.finguard_api.audit.AuditLogService;
import com.finguard.finguard_api.config.CacheConfig;
import com.finguard.finguard_api.loan.LoanRepository;
import com.finguard.finguard_api.loan.dto.LoanResponse;
import com.finguard.finguard_api.user.dto.CustomerActivityResponse;
import com.finguard.finguard_api.user.dto.CustomerOverviewResponse;
import com.finguard.finguard_api.user.dto.CustomerProfileResponse;
import com.finguard.finguard_api.user.dto.UpdateCustomerRequest;
import com.finguard.finguard_api.user.dto.CreateBorrowerRequest;
import com.finguard.finguard_api.user.dto.CreateBorrowerResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/staff/users")
@PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
@RequiredArgsConstructor
public class StaffUserController {

    private final UserRepository userRepository;
    private final LoanRepository loanRepository;
    private final AuditLogService auditLogService;
    private final PasswordEncoder passwordEncoder;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    @PostMapping
    @Transactional
    @CacheEvict(value = CacheConfig.CACHE_ADMIN_USERS, allEntries = true)
    public ResponseEntity<CreateBorrowerResponse> createBorrower(
            @Valid @RequestBody CreateBorrowerRequest request,
            @AuthenticationPrincipal User actor
    ) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalStateException("Email is already registered.");
        }

        String temporaryPassword = request.password() == null || request.password().isBlank()
                ? generateTemporaryPassword()
                : null;
        String rawPassword = temporaryPassword == null ? request.password() : temporaryPassword;
        User borrower = User.builder()
                .fullName(request.fullName().trim())
                .email(email)
                .password(passwordEncoder.encode(rawPassword))
                .phone(normalizeOptional(request.phone()))
                .nationalId(normalizeOptional(request.nationalId()))
                .role(Role.USER)
                .mustChangePassword(true)
                .active(true)
                .build();

        User saved = userRepository.save(borrower);
        auditLogService.record(
                "CUSTOMER_ACCOUNT_CREATED",
                "USER",
                saved.getId(),
                actor,
                "Created borrower account " + saved.getEmail()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(
                new CreateBorrowerResponse(CustomerProfileResponse.from(saved), temporaryPassword)
        );
    }

    @GetMapping("/borrowers")
    @Cacheable(value = CacheConfig.CACHE_ADMIN_USERS, key = "'borrowers_' + (#search != null ? #search : '') + '_' + #pageable.toString()")
    public ResponseEntity<Page<CustomerProfileResponse>> listActiveBorrowers(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        String query = search == null ? "" : search.trim();
        if (query.length() > 100) {
            throw new IllegalArgumentException("Search text must be 100 characters or fewer.");
        }
        Page<User> borrowers = userRepository.searchActiveByRoles(
                List.of(Role.USER, Role.BORROWER),
                query,
                pageable
        );
        return ResponseEntity.ok(borrowers.map(CustomerProfileResponse::from));
    }

    @GetMapping
    @Cacheable(value = CacheConfig.CACHE_ADMIN_USERS, key = "(#search != null ? #search : '') + '_' + #pageable.toString()")
    public ResponseEntity<Page<CustomerProfileResponse>> listUsers(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        String query = search == null ? "" : search.trim();
        if (query.length() > 100) {
            throw new IllegalArgumentException("Search text must be 100 characters or fewer.");
        }
        Page<User> users = query.isEmpty()
                ? userRepository.findAll(pageable)
                : userRepository.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(query, query, pageable);
        return ResponseEntity.ok(users.map(CustomerProfileResponse::from));
    }

    @GetMapping("/{id}/overview")
    @Transactional(readOnly = true)
    public ResponseEntity<CustomerOverviewResponse> getCustomerOverview(@PathVariable Long id) {
        User customer = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        List<LoanResponse> loans = loanRepository
                .findByBorrowerIdOrSubmittedByIdOrderByCreatedAtDesc(id, id, Pageable.unpaged())
                .map(LoanResponse::from)
                .getContent();
        List<Long> loanIds = loans.stream().map(LoanResponse::id).toList();
        List<CustomerActivityResponse> activity = auditLogService.getCustomerActivity(customer, loanIds)
                .stream()
                .map(CustomerActivityResponse::from)
                .toList();
        return ResponseEntity.ok(new CustomerOverviewResponse(
                CustomerProfileResponse.from(customer),
                loans,
                activity
        ));
    }

    @PatchMapping("/{id}")
    @Transactional
    @CacheEvict(value = CacheConfig.CACHE_ADMIN_USERS, allEntries = true)
    public ResponseEntity<CustomerProfileResponse> updateCustomer(
            @PathVariable Long id,
            @Valid @RequestBody UpdateCustomerRequest request,
            @AuthenticationPrincipal User actor
    ) {
        if (!request.hasChanges()) {
            throw new IllegalArgumentException("Provide at least one customer field to update.");
        }

        User customer = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        if (actor.getRole().isStaff() && !customer.getRole().isBorrower()) {
            throw new AccessDeniedException("Staff can only edit customer accounts.");
        }
        if (actor.getId().equals(id) && Boolean.FALSE.equals(request.active())) {
            throw new IllegalStateException("You cannot deactivate your own account.");
        }

        List<String> changes = new java.util.ArrayList<>();
        if (request.fullName() != null) {
            String fullName = request.fullName().trim();
            if (fullName.isEmpty()) {
                throw new IllegalArgumentException("Customer name cannot be blank.");
            }
            if (!fullName.equals(customer.getFullName())) {
                changes.add("fullName changed");
                customer.setFullName(fullName);
            }
        }
        if (request.email() != null) {
            String email = request.email().trim();
            if (!email.equalsIgnoreCase(customer.getEmail())
                    && userRepository.existsByEmailIgnoreCase(email)) {
                throw new IllegalStateException("Email is already in use by another account.");
            }
            if (!email.equals(customer.getEmail())) {
                changes.add("email changed");
                customer.setEmail(email);
            }
        }
        if (request.phone() != null) {
            String phone = request.phone().trim();
            String updatedPhone = phone.isEmpty() ? null : phone;
            if (!java.util.Objects.equals(updatedPhone, customer.getPhone())) {
                changes.add("phone/contact changed");
                customer.setPhone(updatedPhone);
            }
        }
        if (request.nationalId() != null) {
            String nationalId = request.nationalId().trim();
            String updatedNationalId = nationalId.isEmpty() ? null : nationalId;
            if (!java.util.Objects.equals(updatedNationalId, customer.getNationalId())) {
                changes.add("national ID changed");
                customer.setNationalId(updatedNationalId);
            }
        }
        if (request.active() != null && request.active() != customer.isActive()) {
            changes.add("active status changed to " + request.active());
            customer.setActive(request.active());
        }

        if (!changes.isEmpty()) {
            User saved = userRepository.save(customer);
            auditLogService.record(
                    "CUSTOMER_DETAILS_CORRECTED",
                    "USER",
                    saved.getId(),
                    actor,
                    String.join(", ", changes)
            );
            customer = saved;
        }
        return ResponseEntity.ok(CustomerProfileResponse.from(customer));
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private String generateTemporaryPassword() {
        byte[] randomBytes = new byte[24];
        SECURE_RANDOM.nextBytes(randomBytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
    }
}
