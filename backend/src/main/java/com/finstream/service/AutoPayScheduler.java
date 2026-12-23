
package com.finstream.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.finstream.repository.AutoPayRepository;

@Component
public class AutoPayScheduler {

    private static final Logger log =
            LoggerFactory.getLogger(AutoPayScheduler.class);

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private final AutoPayRepository repo;
    private final AutoPayExecutionService executionService;

    public AutoPayScheduler(
            AutoPayRepository repo,
            AutoPayExecutionService executionService) {
        this.repo = repo;
        this.executionService = executionService;
    }

    @Scheduled(
    	    cron = "${app.autopay.cron}",
    	    zone = "${app.autopay.timezone}"
    	)
    public void processDuePayments() {

        LocalDate today = LocalDate.now(ZONE);

        List<java.util.UUID> dueIds = repo
                .findByStatusAndNextRunDateLessThanEqual("ACTIVE", today)
                .stream()
                .map(instruction -> instruction.getId())
                .toList();

        for (java.util.UUID id : dueIds) {
            try {
                executionService.execute(id);
            } catch (Exception ex) {
                log.error("AutoPay execution failed for instruction {}: {}",
                        id, ex.getMessage());
            }
        }
    }
}
