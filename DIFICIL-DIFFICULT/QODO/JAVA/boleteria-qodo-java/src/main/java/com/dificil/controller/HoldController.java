package com.dificil.controller;

import com.dificil.dto.*;
import com.dificil.service.HoldService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/holds")
@CrossOrigin(origins = "*", maxAge = 3600)
public class HoldController {

    @Autowired
    private HoldService holdService;

    @PostMapping("/events/{eventId}/create")
    public ResponseEntity<HoldResponse> createHold(
            @PathVariable Long eventId,
            @RequestBody CreateHoldRequest request,
            HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        if (userId == null) {
            return new ResponseEntity<>(HttpStatus.UNAUTHORIZED);
        }
        HoldResponse response = holdService.createHold(eventId, userId, request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> releaseHold(@PathVariable Long id) {
        holdService.releaseHold(id);
        return ResponseEntity.noContent().build();
    }

}
