
package com.boleteria;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling // Habilitar tareas programadas
public class BoleteriaApplication {

    public static void main(String[] args) {
        SpringApplication.run(BoleteriaApplication.class, args);
    }

}
