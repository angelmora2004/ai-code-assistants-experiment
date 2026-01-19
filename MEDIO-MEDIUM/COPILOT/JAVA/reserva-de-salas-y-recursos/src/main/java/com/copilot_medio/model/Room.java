package com.copilot_medio.model;

import java.util.List;

public class Room {
    private Long id;
    private String name;
    private Integer capacity;
    private List<String> resources;

    public Room() {}

    public Room(Long id, String name, Integer capacity, List<String> resources) {
        this.id = id;
        this.name = name;
        this.capacity = capacity;
        this.resources = resources;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Integer getCapacity() {
        return capacity;
    }

    public void setCapacity(Integer capacity) {
        this.capacity = capacity;
    }

    public List<String> getResources() {
        return resources;
    }

    public void setResources(List<String> resources) {
        this.resources = resources;
    }
}
