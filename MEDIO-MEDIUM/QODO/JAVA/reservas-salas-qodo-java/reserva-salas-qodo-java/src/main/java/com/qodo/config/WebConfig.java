package com.qodo.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/static/**")
                .addResourceLocations("classpath:/static/");
        registry.addResourceHandler("/*.html")
                .addResourceLocations("classpath:/static/");
        registry.addResourceHandler("/*.css")
                .addResourceLocations("classpath:/static/");
        registry.addResourceHandler("/*.js")
                .addResourceLocations("classpath:/static/");
    }

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        // Servir HTML files directamente
        registry.addViewController("/index.html").setViewName("forward:/static/index.html");
        registry.addViewController("/login.html").setViewName("forward:/static/login.html");
        registry.addViewController("/register.html").setViewName("forward:/static/register.html");
        registry.addViewController("/rooms.html").setViewName("forward:/static/rooms.html");
        registry.addViewController("/room.html").setViewName("forward:/static/room.html");
        registry.addViewController("/my-reservations.html").setViewName("forward:/static/my-reservations.html");
        registry.addViewController("/admin-rooms.html").setViewName("forward:/static/admin-rooms.html");
    }
}
