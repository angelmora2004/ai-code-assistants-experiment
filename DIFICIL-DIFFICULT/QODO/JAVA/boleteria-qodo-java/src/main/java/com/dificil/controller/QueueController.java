package com.dificil.controller;

import com.dificil.dto.*;
import com.dificil.service.QueueService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/queue")
@CrossOrigin(origins = "*", maxAge = 3600)
public class QueueController {

    @Autowired
    private QueueService queueService;

    @PostMapping("/events/{eventId}/enter")
    public ResponseEntity<QueueEntryDto> enterQueue(
            @PathVariable Long eventId,
            HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        if (userId == null) {
            return new ResponseEntity<>(HttpStatus.UNAUTHORIZED);
        }
        QueueEntryDto entry = queueService.enterQueue(eventId, userId);
        return new ResponseEntity<>(entry, HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    public ResponseEntity<QueueEntryDto> getQueuePosition(@PathVariable Long id) {
        QueueEntryDto entry = queueService.getQueuePosition(id);
        return ResponseEntity.ok(entry);
    }

}
