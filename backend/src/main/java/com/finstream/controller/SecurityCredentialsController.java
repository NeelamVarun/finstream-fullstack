package com.finstream.controller;

import com.finstream.entity.User;
import com.finstream.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/security")
public class SecurityCredentialsController {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    public SecurityCredentialsController(UserRepository users, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    private User requireUser(Authentication auth) {
        return users.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    @PutMapping("/mpin")
    @Transactional
    public Map<String, String> changeMpin(Authentication auth, @RequestBody Map<String, String> body) {
        var user = requireUser(auth);
        String currentMpin = body.getOrDefault("currentMpin", "");
        String newMpin = body.getOrDefault("newMpin", "");

        if (!passwordEncoder.matches(currentMpin, user.getMpinHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current MPIN is incorrect");
        }
        if (!newMpin.matches("^[0-9]{4}$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New MPIN must be exactly 4 digits");
        }
        if (currentMpin.equals(newMpin)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New MPIN must differ from current MPIN");
        }

        user.setMpinHash(passwordEncoder.encode(newMpin));
        users.save(user);
        return Map.of("message", "MPIN updated successfully");
    }

    @PutMapping("/password")
    @Transactional
    public Map<String, String> changePassword(Authentication auth, @RequestBody Map<String, String> body) {
        var user = requireUser(auth);
        String currentPassword = body.getOrDefault("currentPassword", "");
        String newPassword = body.getOrDefault("newPassword", "");

        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        if (newPassword.length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password must be at least 8 characters");
        }
        if (currentPassword.equals(newPassword)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password must differ from current password");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        users.save(user);
        return Map.of("message", "Password updated successfully");
    }
}
