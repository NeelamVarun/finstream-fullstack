
package com.finstream.config;

import com.finstream.entity.User;
import com.finstream.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
public class AdminBootstrapConfig implements ApplicationRunner {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    @Value("${ADMIN_EMAIL:}")
    private String adminEmail;

    @Value("${ADMIN_PASSWORD:}")
    private String adminPassword;

    public AdminBootstrapConfig(
            UserRepository users,
            PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {

        if (adminEmail == null || adminEmail.isBlank()
                || adminPassword == null || adminPassword.isBlank()) {
            throw new IllegalStateException(
                    "ADMIN_EMAIL and ADMIN_PASSWORD must be configured");
        }

        adminEmail = adminEmail.trim().toLowerCase();

        var existingUser = users.findByEmailIgnoreCase(adminEmail);

        if (existingUser.isPresent()) {

            if (!"ADMIN".equals(existingUser.get().getRole())) {
                throw new IllegalStateException(
                        "Configured admin email belongs to a non-admin user");
            }

            System.out.println("FinStream admin account already exists.");
            return;
        }

        User admin = new User();

        admin.setEmail(adminEmail);
        admin.setFullName("FinStream Administrator");
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));

        // Admin MPIN is generated internally for the required entity field.
        String randomMpin = String.format(
                "%04d", new SecureRandom().nextInt(10000));

        admin.setMpinHash(passwordEncoder.encode(randomMpin));
        admin.setRole("ADMIN");

        users.save(admin);

        System.out.println("FinStream admin account created successfully.");
        System.out.println("Admin email: " + adminEmail);
    }
}
