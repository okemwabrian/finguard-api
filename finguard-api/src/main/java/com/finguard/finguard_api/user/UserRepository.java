package com.finguard.finguard_api.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    List<User> findAllByNationalIdIgnoreCase(String nationalId);
    List<User> findByActiveTrueAndRoleIn(Collection<Role> roles);
    Page<User> findByActiveTrueAndRoleIn(Collection<Role> roles, Pageable pageable);
    boolean existsByEmail(String email);
}
