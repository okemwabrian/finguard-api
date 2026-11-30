package com.finguard.finguard_api.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    List<User> findAllByNationalIdIgnoreCase(String nationalId);
    List<User> findByActiveTrueAndRoleIn(Collection<Role> roles);
    Page<User> findByActiveTrueAndRoleIn(Collection<Role> roles, Pageable pageable);
    boolean existsByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
    Page<User> findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(
            String fullName, String email, Pageable pageable);

    @Query("""
            select u from User u
            where u.active = true
              and u.role in :roles
              and (:search = '' or lower(u.fullName) like lower(concat('%', :search, '%'))
                   or lower(u.email) like lower(concat('%', :search, '%')))
            """)
    Page<User> searchActiveByRoles(
            @Param("roles") Collection<Role> roles,
            @Param("search") String search,
            Pageable pageable
    );
}
