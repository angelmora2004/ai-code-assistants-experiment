
package com.boleteria.scheduler;

import com.boleteria.entity.Hold;
import com.boleteria.repository.HoldRepository;
import com.boleteria.service.HoldService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class HoldScheduler {

    private final HoldRepository holdRepository;
    private final HoldService holdService;

    @Scheduled(fixedRateString = "${app.holds.expiration-check-ms}")
    public void expireHolds() {
        log.debug("Running hold expiration job...");
        List<Hold> expiredHolds = holdRepository.findByExpiresAtBefore(Instant.now());

        if (!expiredHolds.isEmpty()) {
            log.info("Found {} expired holds to process.", expiredHolds.size());
            for (Hold hold : expiredHolds) {
                try {
                    holdService.expireHold(hold.getId());
                } catch (Exception e) {
                    log.error("Error expiring hold {}: {}", hold.getId(), e.getMessage(), e);
                }
            }
        }
    }
}
