package com.finstream.controller;

import com.finstream.entity.BankTransaction;
import com.finstream.service.PurchaseSimulatorService;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

@RestController
@RequestMapping("/api/v1/simulator")
public class PurchaseSimulatorController {

    private final PurchaseSimulatorService service;

    public PurchaseSimulatorController(PurchaseSimulatorService service) {
        this.service = service;
    }

    @PostMapping("/purchase")
    public PurchaseResponse simulatePurchase(
            Authentication auth,
            @RequestParam String category) {

        BankTransaction transaction =
                service.simulatePurchase(auth.getName(), category);

        return new PurchaseResponse(
                transaction.getId(),
                transaction.getCategory(),
                transaction.getDescription(),
                transaction.getAmount(),
                transaction.getStatus(),
                transaction.getCreatedAt()
        );
    }

    @PostMapping("/batch")
    public BatchResponse simulateBatch(
            Authentication auth,
            @RequestBody BatchRequest request) {

        int count = request.count() <= 0 ? 5 : Math.min(request.count(), 20);
        int poolSize = request.threadPoolSize() <= 0 ? 4 : Math.min(request.threadPoolSize(), 8);
        String poolType = request.poolType() == null ? "FIXED" : request.poolType().toUpperCase();
        String category = request.category() == null ? "Shopping" : request.category();

        if (!List.of("FIXED", "SINGLE", "CACHED").contains(poolType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "poolType must be FIXED, SINGLE, or CACHED");
        }

        AtomicInteger threadCounter = new AtomicInteger(1);
        ThreadFactory namedFactory = r -> {
            Thread t = new Thread(r);
            t.setName("finstream-worker-" + threadCounter.getAndIncrement());
            return t;
        };

        ExecutorService executor = switch (poolType) {
            case "SINGLE" -> Executors.newSingleThreadExecutor(namedFactory);
            case "CACHED" -> Executors.newCachedThreadPool(namedFactory);
            default -> Executors.newFixedThreadPool(poolSize, namedFactory);
        };

        String email = auth.getName();
        long batchStartNs = System.nanoTime();

        try {
            List<Callable<TaskResult>> callables = new ArrayList<>();
            for (int i = 1; i <= count; i++) {
                final int taskIndex = i;
                callables.add(() -> {
                    long taskStartNs = System.nanoTime();
                    long offsetMs = TimeUnit.NANOSECONDS.toMillis(taskStartNs - batchStartNs);
                    String threadName = Thread.currentThread().getName();
                    try {
                        BankTransaction tx = service.simulatePurchase(email, category);
                        long durationMs = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - taskStartNs);
                        return new TaskResult(
                                taskIndex,
                                threadName,
                                offsetMs,
                                durationMs,
                                tx.getStatus(),
                                tx.getAmount(),
                                tx.getId(),
                                null
                        );
                    } catch (Exception ex) {
                        long durationMs = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - taskStartNs);
                        String err = ex instanceof ResponseStatusException rse
                                ? rse.getReason()
                                : ex.getMessage();
                        return new TaskResult(
                                taskIndex,
                                threadName,
                                offsetMs,
                                durationMs,
                                "FAILED",
                                null,
                                null,
                                err
                        );
                    }
                });
            }

            List<Future<TaskResult>> futures = executor.invokeAll(callables);
            List<TaskResult> results = new ArrayList<>();
            for (Future<TaskResult> f : futures) {
                results.add(f.get());
            }

            long totalWallTimeMs = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - batchStartNs);
            long sumTaskTimeMs = results.stream().mapToLong(TaskResult::durationMs).sum();
            int succeeded = (int) results.stream().filter(r -> !"FAILED".equals(r.status())).count();
            int failed = results.size() - succeeded;
            int distinctThreads = (int) results.stream().map(TaskResult::threadName).distinct().count();

            return new BatchResponse(
                    poolType,
                    "SINGLE".equals(poolType) ? 1 : ("CACHED".equals(poolType) ? distinctThreads : poolSize),
                    count,
                    succeeded,
                    failed,
                    totalWallTimeMs,
                    sumTaskTimeMs,
                    distinctThreads,
                    results
            );
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Batch simulation interrupted");
        } catch (ExecutionException ee) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Batch simulation failed");
        } finally {
            executor.shutdownNow();
        }
    }

    public record PurchaseResponse(
            UUID transactionId,
            String category,
            String description,
            BigDecimal amount,
            String status,
            OffsetDateTime createdAt
    ) {}

    public record BatchRequest(
            String category,
            int count,
            String poolType,
            int threadPoolSize
    ) {}

    public record TaskResult(
            int taskIndex,
            String threadName,
            long startOffsetMs,
            long durationMs,
            String status,
            BigDecimal amount,
            UUID transactionId,
            String error
    ) {}

    public record BatchResponse(
            String poolType,
            int configuredPoolSize,
            int totalTasks,
            int succeeded,
            int failed,
            long totalWallTimeMs,
            long sumTaskTimeMs,
            int distinctThreadsUsed,
            List<TaskResult> tasks
    ) {}
}
