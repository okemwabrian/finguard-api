package com.finguard.finguard_api.user;

import com.finguard.finguard_api.user.dto.BorrowerContactResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/staff/borrowers")
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
@RequiredArgsConstructor
public class StaffDirectoryController {

    private final UserRepository userRepository;

    @GetMapping
    public Page<BorrowerContactResponse> listBorrowers(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return userRepository.findByActiveTrueAndRoleIn(List.of(Role.USER, Role.BORROWER), pageable)
            .map(BorrowerContactResponse::from);
    }
}
