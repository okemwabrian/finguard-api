package com.finguard.finguard_api.user;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RoleCompatibilityTest {

    @Test
    @SuppressWarnings("deprecation")
    void legacyRolesMapToTheThreeCanonicalAuthorities() {
        User legacyBorrower = User.builder().role(Role.BORROWER).build();
        User legacyStaff = User.builder().role(Role.CREDIT_ANALYST).build();
        User legacySuperAdmin = User.builder().role(Role.SUPER_ADMIN).build();

        assertTrue(legacyBorrower.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_USER")));
        assertTrue(legacyStaff.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_STAFF")));
        assertTrue(legacySuperAdmin.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_ADMIN")));
        assertTrue(Role.BORROWER.isBorrower());
        assertTrue(Role.LOAN_OFFICER.isStaff());
        assertEquals(Role.USER, Role.canonical(Role.BORROWER));
        assertEquals(Role.STAFF, Role.canonical(Role.CREDIT_ANALYST));
        assertEquals(Role.ADMIN, Role.canonical(Role.SUPER_ADMIN));
    }
}
