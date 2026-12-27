package com.finstream.controller;

import com.finstream.entity.Account;
import com.finstream.entity.BankTransaction;
import com.finstream.entity.User;
import com.finstream.repository.AccountRepository;
import com.finstream.repository.TransactionRepository;
import com.finstream.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/ai")
public class AiAssistantController {

    private final UserRepository users;
    private final AccountRepository accounts;
    private final TransactionRepository transactions;
    private final RestClient restClient;
    private final String aiServiceUrl;

    public AiAssistantController(
            UserRepository users,
            AccountRepository accounts,
            TransactionRepository transactions,
            @Value("${app.ai.url:http://localhost:8000}") String aiServiceUrl) {
        this.users = users;
        this.accounts = accounts;
        this.transactions = transactions;
        this.restClient = RestClient.builder()
                .requestFactory(new SimpleClientHttpRequestFactory())
                .build();
        this.aiServiceUrl = aiServiceUrl;
    }

    @PostMapping("/ask")
    @Transactional(readOnly = true)
    public AiChatResponse ask(Authentication auth, @RequestBody AiChatRequest request) {
        if (request.question() == null || request.question().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Question is required");
        }
        if (request.geminiApiKey() == null || request.geminiApiKey().trim().length() < 10) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A valid Gemini API key is required");
        }

        User user = users.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        List<Account> userAccounts = accounts.findByUser_Id(user.getId());
        if (userAccounts.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No bank account found");
        }

        Account account = userAccounts.get(0);
        String acctNo = account.getAccountNumber();

        List<BankTransaction> recent = transactions
                .findTop50ByFromAccount_AccountNumberOrToAccount_AccountNumberOrderByCreatedAtDesc(acctNo, acctNo);

        Map<String, Object> accountSummary = new LinkedHashMap<>();
        accountSummary.put("customerName", user.getFullName());
        accountSummary.put("accountNumber", acctNo);
        accountSummary.put("balance", account.getBalance());
        accountSummary.put("currency", account.getCurrency());
        accountSummary.put("status", account.getStatus());
        accountSummary.put("kycStatus", account.getKycStatus());
        accountSummary.put("monthlyBudget", user.getMonthlyBudget());
        accountSummary.put("perTxnLimit", account.getPerTxnLimit());
        accountSummary.put("dailyTransferLimit", account.getDailyTransferLimit());

        List<Map<String, Object>> txPayload = recent.stream().limit(30).map(t -> {
            String fromNo = t.getFromAccount() != null ? t.getFromAccount().getAccountNumber() : null;
            String direction = acctNo.equals(fromNo) ? "DEBIT" : "CREDIT";
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("createdAt", t.getCreatedAt() != null ? t.getCreatedAt().toString() : "");
            row.put("direction", direction);
            row.put("amount", t.getAmount());
            row.put("category", t.getCategory());
            row.put("status", t.getStatus());
            row.put("description", t.getDescription() != null ? t.getDescription() : "");
            return row;
        }).toList();

        Map<String, Object> payload = Map.of(
                "question", request.question().trim(),
                "geminiApiKey", request.geminiApiKey().trim(),
                "accountSummary", accountSummary,
                "recentTransactions", txPayload
        );

        try {
            AiChatResponse response = restClient.post()
                    .uri(aiServiceUrl + "/chat")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(AiChatResponse.class);

            if (response == null || response.reply() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Empty response from AI service");
            }
            return response;
        } catch (RestClientResponseException ex) {
            HttpStatus status = HttpStatus.resolve(ex.getStatusCode().value());
            throw new ResponseStatusException(
                    status != null ? status : HttpStatus.BAD_GATEWAY,
                    ex.getResponseBodyAsString()
            );
        } catch (ResourceAccessException ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "FinStream AI Python service is not reachable at " + aiServiceUrl
            );
        }
    }

    public record AiChatRequest(String question, String geminiApiKey) {}

    public record AiChatResponse(String reply, String model) {}
}
