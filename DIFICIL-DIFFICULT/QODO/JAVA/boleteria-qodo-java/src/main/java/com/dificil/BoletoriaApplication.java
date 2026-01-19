package com.dificil;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class BoletoriaApplication {

    public static void main(String[] args) {
        SpringApplication.run(BoletoriaApplication.class, args);
    }

}
