package com.gestion_estudiantes;

import org.springframework.boot.SpringApplication;

public class Main {
    public static void main(String[] args) {
        // Delegar al arranque de Spring Boot para ejecutar la app web
        SpringApplication.run(GestionEstudiantesApplication.class, args);
    }
}