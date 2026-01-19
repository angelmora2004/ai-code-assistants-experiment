package com.qodo.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.util.List;

public class RoomDtos {
    public record RoomRequest(@NotBlank String name, @Min(1) int capacity, List<String> resources) {}
    public record RoomResponse(Long id, String name, int capacity, List<String> resources) {}
    public record PageResponse(List<RoomResponse> content, int page, int size, long total, int totalPages) {}
}
