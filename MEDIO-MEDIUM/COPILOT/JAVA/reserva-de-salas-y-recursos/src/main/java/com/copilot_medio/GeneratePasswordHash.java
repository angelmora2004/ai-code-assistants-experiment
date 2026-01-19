package com.copilot_medio;

import org.mindrot.jbcrypt.BCrypt;

public class GeneratePasswordHash {
    public static void main(String[] args) {
        String password = "password123";
        String hash = BCrypt.hashpw(password, BCrypt.gensalt(10));
        
        System.out.println("Password: " + password);
        System.out.println("Hash: " + hash);
        System.out.println("\nVerifying hash...");
        boolean matches = BCrypt.checkpw(password, hash);
        System.out.println("Hash verification: " + matches);
        
        // Also verify the old hash
        String oldHash = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";
        System.out.println("\nVerifying old hash from migration...");
        boolean oldMatches = BCrypt.checkpw(password, oldHash);
        System.out.println("Old hash verification: " + oldMatches);
    }
}
