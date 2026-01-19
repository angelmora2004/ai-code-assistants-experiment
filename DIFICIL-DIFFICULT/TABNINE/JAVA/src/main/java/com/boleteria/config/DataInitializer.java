package com.boleteria.config;

import com.boleteria.entity.User;
import com.boleteria.entity.User.Role;
import com.boleteria.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        // Crear usuarios de prueba si no existen
        createDefaultUsers();
    }

    private void createDefaultUsers() {
        // Crear usuario regular de prueba
        if (!userRepository.findByEmail("juan@example.com").isPresent()) {
            User juan = new User();
            juan.setName("Juan Pérez");
            juan.setEmail("juan@example.com");
            juan.setUsername("juan@example.com");
            juan.setPassword(passwordEncoder.encode("password123"));
            juan.setRole(Role.USER);
            userRepository.save(juan);
            System.out.println("✅ Usuario de prueba creado: juan@example.com / password123");
        }

        // Crear usuario admin de prueba
        if (!userRepository.findByEmail("admin@example.com").isPresent()) {
            User admin = new User();
            admin.setName("Admin User");
            admin.setEmail("admin@example.com");
            admin.setUsername("admin@example.com");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setRole(Role.ADMIN);
            userRepository.save(admin);
            System.out.println("✅ Usuario admin de prueba creado: admin@example.com / admin123");
        }
    }
}
